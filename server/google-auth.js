const crypto = require("node:crypto");
const { OAuth2Client } = require("google-auth-library");
const { read, write, mutation } = require("./storage");
const { validEmail } = require("./config");

const lifetime = 10 * 60 * 1000;
const verifier = new OAuth2Client();

function googleAuth(app, { origin, createSession, publicUser }) {
  const secure = process.env.NODE_ENV === "production";
  const cookie = secure ? "__Host-ti_google" : "ti_google";
  const options = { secure, httpOnly: true, sameSite: "strict", path: "/" };
  app.locals.verifyGoogle = async (idToken, audience) =>
    (await verifier.verifyIdToken({ idToken, audience })).getPayload();

  app.get("/api/auth/google", (_req, res) => {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) return res.json({ enabled: false });
    const nonce = crypto.randomBytes(32).toString("hex");
    res.cookie(cookie, nonce, { ...options, maxAge: lifetime });
    res.json({ enabled: true, clientId, nonce });
  });

  app.post("/api/auth/google", async (req, res) => {
    const audience = process.env.GOOGLE_CLIENT_ID;
    if (!audience) return res.status(503).json({message:"Google sign-in is unavailable. Use email and password."});
    if (req.get("origin") !== origin) return res.status(403).json({message:"Open sign-in on the TravelIndia website."});
    const nonce = (req.headers.cookie || "").match(new RegExp("(?:^|;\\s*)" + cookie + "=([a-f0-9]{64})(?:;|$)"))?.[1];
    const credential = req.body?.credential;
    const invalid = {message:"Google sign-in expired or could not be verified. Try again."};
    if (!nonce || typeof credential !== "string" || !credential.length || credential.length > 16384)
      return res.status(401).json(invalid);
    let claims;
    try { claims = await app.locals.verifyGoogle(credential, audience); }
    catch { return res.status(401).json(invalid); }
    const now = Date.now();
    if (!claims || claims.nonce !== nonce || claims.aud !== audience || (claims.azp && claims.azp !== audience) ||
        !["accounts.google.com","https://accounts.google.com"].includes(claims.iss) ||
        !Number.isFinite(claims.iat) || claims.iat * 1000 < now - lifetime || claims.iat * 1000 > now + 60000 ||
        !Number.isFinite(claims.exp) || claims.exp * 1000 <= now || claims.email_verified !== true ||
        !validEmail(claims.email) || typeof claims.sub !== "string" || !claims.sub.length || claims.sub.length > 255)
      return res.status(401).json(invalid);

    return mutation(async (_req, reply) => {
      const used = Object.fromEntries(Object.entries(await read("google-used-nonces", {})).filter(([,until]) => until > Date.now()));
      if (used[nonce]) return reply.status(401).json(invalid);
      const users = await read("users", []);
      const email = claims.email.toLowerCase();
      let user = users.find(u => u.googleSubject === claims.sub);
      if (user?.disabled) return reply.status(403).json({message:"This account is unavailable."});
      if (!user) {
        if (users.some(u => u.email.toLowerCase() === email))
          return reply.status(409).json({message:"An account already uses this email. Sign in with your password."});
        user = {id:crypto.randomUUID(), googleSubject:claims.sub, email,
          name:(typeof claims.name === "string" && claims.name.trim().slice(0,80)) || email.split("@")[0],
          role:"traveler", createdAt:new Date().toISOString()};
        await write("users", [...users, user]);
      }
      used[nonce] = Date.now() + lifetime + 60000;
      await write("google-used-nonces", used);
      await createSession(user, reply);
      reply.clearCookie(cookie, options);
      reply.json({user:publicUser(user)});
    })(req,res);
  });
}
module.exports = {googleAuth};
