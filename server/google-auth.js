const crypto = require("node:crypto");
const { OAuth2Client } = require("google-auth-library");
const { mutation, read, write } = require("./storage");
const { validEmail } = require("./config");

const lifetime = 10 * 60_000;
const collection = "google-challenges";
const hex = /^[a-f0-9]{64}$/;
const webClient = /^[\w-]+\.apps\.googleusercontent\.com$/;
const digest = value => crypto.createHash("sha256").update(value).digest("hex");
const random = () => crypto.randomBytes(32).toString("hex");

function failure(res, status, code, message) {
  console.warn("Google sign-in rejected:", code);
  return res.status(status).json({ code, message });
}
function expired(res) {
  return failure(res, 401, "challenge_expired", "Sign-in expired or browser cookies were blocked. Allow cookies for TravelIndia and try again.");
}
async function activeChallenges() {
  const rows = await read(collection, {});
  return Object.fromEntries(Object.entries(rows).filter(([, row]) => row.until > Date.now()));
}
function verifiedIdentity(claims, audience) {
  const now = Date.now();
  if (!claims || !["https://accounts.google.com", "accounts.google.com"].includes(claims.iss) ||
      claims.aud !== audience || (claims.azp !== undefined && claims.azp !== audience) ||
      !Number.isFinite(claims.exp) || claims.exp * 1000 <= now ||
      !Number.isFinite(claims.iat) || claims.iat * 1000 < now - lifetime || claims.iat * 1000 > now + 60_000 ||
      claims.email_verified !== true || !validEmail(claims.email) ||
      typeof claims.sub !== "string" || !claims.sub.trim() || claims.sub.length > 255 ||
      typeof claims.nonce !== "string" || !hex.test(claims.nonce)) return null;
  const email = claims.email.toLowerCase();
  let picture = null;
  if (typeof claims.picture === "string" && claims.picture.length <= 2048) {
    try {
      const url = new URL(claims.picture);
      if (url.protocol === "https:" && !url.username && !url.password) picture = url.href;
    } catch { /* A missing or malformed avatar does not invalidate the identity. */ }
  }
  return { subject: claims.sub, email, picture, name: (typeof claims.name === "string" && claims.name.trim().slice(0, 80)) || email.split("@")[0] };
}

function googleAuth(app, { origin, createSession, publicUser, passwordMatches }) {
  const secure = process.env.NODE_ENV === "production";
  const options = { httpOnly: true, secure, sameSite: "strict", path: "/" };
  const cookieName = nonce => (secure ? "__Host-" : "") + "ti_g_" + nonce.slice(0, 20);
  const verifier = new OAuth2Client();
  app.locals.verifyGoogle = async (credential, audience) =>
    (await verifier.verifyIdToken({ idToken: credential, audience })).getPayload();

  // A distinct verifier cookie lets login and registration stay open in different tabs.
  function belongsToBrowser(req, nonce, row) {
    if (typeof nonce !== "string" || !hex.test(nonce) || !row) return false;
    const key = cookieName(nonce) + "=";
    const cookie = (req.headers.cookie || "").split(/;\s*/).find(part => part.startsWith(key));
    const proof = cookie?.slice(key.length);
    return !!proof && hex.test(proof) && digest(proof) === row.proofHash;
  }
  function sameOrigin(req, res, next) {
    if (req.get("origin") !== origin)
      return failure(res, 403, "wrong_origin", "Open the TravelIndia website at its configured address and try again.");
    if (!req.is("application/json")) return failure(res, 415, "invalid_request", "Send sign-in details as JSON.");
    next();
  }
  async function finish(res, nonce, rows, users, user, identity) {
    user.googleSubject = identity.subject;
    user.authProvider = user.passwordHash ? "password+google" : "google";
    user.profilePicture = identity.picture;
    user.lastLoginAt = new Date().toISOString();
    delete rows[nonce];
    await write(collection, rows);
    await write("users", users);
    await createSession(user, res);
    res.clearCookie(cookieName(nonce), options);
    return res.json({ user: publicUser(user) });
  }

  app.get("/api/auth/google", mutation(async (req, res) => {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId || !webClient.test(clientId)) return res.json({ enabled: false });
    const nonce = random(), proof = random();
    const rows = await activeChallenges();
    const names = (req.headers.cookie || "").split(/;\s*/).map(part => part.split("=",1)[0])
      .filter(name => name.startsWith(cookieName("")) && /^[a-f0-9]{20}$/.test(name.slice(cookieName("").length)));
    // Bound the size of the Cookie header even if the visitor repeatedly abandons sign-in.
    for (const name of names.slice(0, Math.max(0,names.length - 5))) res.clearCookie(name, options);
    rows[nonce] = { proofHash: digest(proof), until: Date.now() + lifetime, clientId };
    await write(collection, rows);
    res.cookie(cookieName(nonce), proof, { ...options, maxAge: lifetime });
    return res.json({ enabled: true, clientId, origin, nonce });
  }));

  app.post("/api/auth/google", sameOrigin, async (req, res) => {
    const audience = process.env.GOOGLE_CLIENT_ID;
    if (!audience || !webClient.test(audience)) return failure(res, 503, "unconfigured", "Google sign-in is unavailable. Use your email and password.");
    const credential = req.body?.credential;
    if (typeof credential !== "string" || !credential || credential.length > 16384)
      return failure(res, 400, "invalid_request", "Choose a Google account to continue.");
    let identity, nonce;
    try {
      const claims = await app.locals.verifyGoogle(credential, audience);
      identity = verifiedIdentity(claims, audience);
      nonce = claims?.nonce;
    } catch (error) {
      const transient = error.response?.status >= 500 || ["ENOTFOUND","EAI_AGAIN","ECONNRESET","ETIMEDOUT"].includes(error.code);
      if (transient) {
        console.warn("Google sign-in: signing keys temporarily unavailable.");
        return failure(res, 503, "provider_unavailable", "Google could not be reached. Try signing in again.");
      }
    }
    if (!identity) return failure(res, 401, "invalid_credential", "Google could not verify this sign-in. Choose your account again.");
    return mutation(async (_req, reply) => {
      const rows = await activeChallenges();
      const row = rows[nonce];
      if (!belongsToBrowser(req, nonce, row) || row.clientId !== audience || row.link) return expired(reply);
      const users = await read("users", []);
      let user = users.find(item => item.googleSubject === identity.subject);
      if (!user) {
        user = users.find(item => item.email.toLowerCase() === identity.email);
        if (user && !user.disabled && !user.googleSubject && user.passwordHash) {
          row.link = { userId: user.id, identity, attempts: 0 };
          await write(collection, rows);
          return reply.json({ linkRequired: true, challengeId: nonce, email: identity.email });
        }
        if (user) {
          delete rows[nonce];
          await write(collection, rows);
          reply.clearCookie(cookieName(nonce), options);
          return failure(reply, 409, "account_conflict", "This account cannot be linked. Use its existing sign-in method.");
        }
        user = { id: crypto.randomUUID(), name: identity.name, email: identity.email, role: "traveler", createdAt: new Date().toISOString() };
        users.push(user);
      }
      if (user.disabled) {
        delete rows[nonce];
        await write(collection, rows);
        reply.clearCookie(cookieName(nonce), options);
        return failure(reply, 403, "disabled", "This account is unavailable.");
      }
      return finish(reply, nonce, rows, users, user, identity);
    })(req, res);
  });

  app.post("/api/auth/google/link", sameOrigin, mutation(async (req, res) => {
    const { challengeId, password } = req.body || {};
    if (typeof password !== "string" || !password || password.length > 256)
      return failure(res, 422, "invalid_password", "Enter your current TravelIndia password.");
    const rows = await activeChallenges();
    const row = typeof challengeId === "string" && hex.test(challengeId) ? rows[challengeId] : null;
    if (!belongsToBrowser(req, challengeId, row) || row.clientId !== process.env.GOOGLE_CLIENT_ID || !row.link) return expired(res);
    const { userId, identity } = row.link;
    const users = await read("users", []);
    const user = users.find(item => item.id === userId);
    if (!user || user.disabled || !user.passwordHash || user.email.toLowerCase() !== identity.email ||
        user.googleSubject || users.some(item => item.googleSubject === identity.subject)) {
      delete rows[challengeId];
      await write(collection, rows);
      res.clearCookie(cookieName(challengeId), options);
      return failure(res, 409, "account_conflict", "Account details changed. Start Google sign-in again.");
    }
    if (!passwordMatches(password, user.passwordHash)) {
      if (++row.link.attempts >= 5) delete rows[challengeId];
      await write(collection, rows);
      if (!rows[challengeId]) {
        res.clearCookie(cookieName(challengeId), options);
        return expired(res);
      }
      return failure(res, 401, "password_incorrect", "The TravelIndia password is incorrect. Try again.");
    }
    return finish(res, challengeId, rows, users, user, identity);
  }));

  app.use("/api/auth/google", (err, _req, res, next) => {
    if (err.status === 400 || err.status === 413) return next(err);
    console.error("Google sign-in storage/service failure", err.name);
    res.status(503).json({code:"service_unavailable", message:"TravelIndia couldn't finish sign-in. Please retry when the service is available."});
  });
}
module.exports = { googleAuth };
