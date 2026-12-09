require("dotenv").config({ quiet: true });
const express = require("express");
const cors = require("cors");
const crypto = require("crypto");
const { mutation, read, write, healthy } = require("./storage");
const { clientOrigin, calendarDate, validEmail } = require("./config");
const { planner, shortText } = require("./planner");

const app = express();
const PORT = process.env.PORT || 5000;

const origin = clientOrigin(process.env.CLIENT_URL, process.env.NODE_ENV === "production");

const { portal, visible } = require("./portal");
const { offline, providerItinerary } = require("./itinerary");
const { rateLimit } = require("express-rate-limit");
const path = require("node:path");
const textField = value => typeof value === "string" ? value : "";
const validNumber = value => (typeof value === "number" || (typeof value === "string" && value.trim() !== "")) && Number.isFinite(Number(value));
if(process.env.TRUST_PROXY_HOPS==="1")app.set("trust proxy",1);
app.disable("x-powered-by");
app.use(require("helmet")({referrerPolicy:{policy:"strict-origin-when-cross-origin"},contentSecurityPolicy:{directives:{imgSrc:["'self'","data:","https:"],scriptSrc:["'self'","https://accounts.google.com/gsi/client"],connectSrc:["'self'","https://accounts.google.com/gsi/"],frameSrc:["https://www.google.com","https://accounts.google.com/gsi/"],mediaSrc:["'self'","https://videos.pexels.com"],fontSrc:["'self'","https://fonts.gstatic.com","data:"],styleSrc:["'self'","'unsafe-inline'","https://fonts.googleapis.com","https://accounts.google.com/gsi/style"],upgradeInsecureRequests:process.env.NODE_ENV==="production"?[]:null}},crossOriginOpenerPolicy:{policy:"same-origin-allow-popups"},crossOriginResourcePolicy:{policy:"cross-origin"}}));
app.use(cors({origin,credentials:true}));
app.use("/api", (req,res,next)=>{
  if(req.headers.origin && !["GET","HEAD","OPTIONS"].includes(req.method) && req.headers.origin!==origin && !(process.env.NODE_ENV!=="production" && req.headers.origin===req.protocol+"://"+req.get("host")))return res.status(403).json({message:"Unrecognized request origin."});
  res.set("Cache-Control","no-store");next();
});
app.get("/api/health", async (_req, res) => {
  if (!await healthy()) return res.status(503).json({ ok: false, message: "Database unavailable." });
  res.json({ ok: true, timestamp: new Date().toISOString() });
});
app.use("/api",rateLimit({windowMs:60000,limit:600,standardHeaders:"draft-7",legacyHeaders:false,message:{message:"Too many requests. Retry in a minute."}}));
app.use("/api/auth/google", rateLimit({windowMs:600000, limit:60, skip:req=>req.method!=="GET", message:{message:"Too many sign-in attempts. Please try again later."}}));
app.use(["/api/auth/google","/api/auth/login","/api/auth/register","/api/auth/reset","/api/auth/forgot","/api/trip"],rateLimit({windowMs:600000,limit:35,skip:req=>req.method==="GET",message:{message:"Please wait before trying again."}}));
app.use(["/api/contact", "/api/newsletter", "/api/bookings"], rateLimit({windowMs:600000,limit:35,message:{message:"Too many submissions. Please try again later."}}));
app.use(express.json({ limit: "1mb" }));

const readUsers = async () => await read("users", []);
const writeUsers = async users => await write("users", users);
const tokenKey = token => crypto.createHash("sha256").update(token).digest("hex");

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function passwordMatches(password, storedHash) {
  const [salt, knownHash] = String(storedHash || "").split(":");
  if (!/^[a-f0-9]{32}$/i.test(salt) || !/^[a-f0-9]{128}$/i.test(knownHash) || password.length > 256 || !password.length) return false;
  const providedHash = crypto.scryptSync(password, salt, 64).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(knownHash, "hex"), Buffer.from(providedHash, "hex"));
}

function publicUser(user) {
  return { role: user.role || "traveler", id: user.id, name: user.name, email: user.email, createdAt: user.createdAt };
}

function sessionToken(req){return req.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/i)?.[1] || (req.headers.cookie||"").match(/(?:^|;\s*)ti_session=([a-f0-9]{64})(?:;|$)/)?.[1] || "";}
async function createSession(user,res) {
  const token = crypto.randomBytes(32).toString("hex");
  const sessions = Object.fromEntries(Object.entries(await read("sessions", {})).filter(([, s]) => s.expiresAt > Date.now()));
  sessions[tokenKey(token)] = { userId: user.id, expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 7 };
  await write("sessions", sessions);
  res.cookie("ti_session",token,{httpOnly:true,sameSite:"lax",secure:process.env.NODE_ENV==="production",maxAge:7*86400000,path:"/"});
  return res.req.headers["x-session-mode"]==="cookie"?undefined:token;
}

async function currentUser(req) {
  const token = sessionToken(req);
  const session = token && (await read("sessions", {}))[tokenKey(token)];
  if (!session || session.expiresAt < Date.now()) return null;
  return (await readUsers()).find((user) => !user.disabled && user.id === session.userId) || null;
}

require("./google-auth").googleAuth(app, {origin, createSession, publicUser, passwordMatches});
app.use("/api",portal({currentUser,hashPassword}));
app.use("/api/planner", planner(currentUser));
const formatDestination = (destination) => ({ ...destination, priceFormatted: `₹${destination.price.toLocaleString("en-IN")}` });




app.post("/api/auth/register", mutation(async (req, res) => {
  const name = textField(req.body?.name).trim();
  const email = textField(req.body?.email).trim().toLowerCase();
  const password = textField(req.body?.password);
  if (name.length < 2 || name.length > 80) return res.status(422).json({ message: "Please enter your full name." });
  if (!validEmail(email)) return res.status(422).json({ message: "Please enter a valid email address." });
  if (password.length < 8 || password.length>256) return res.status(422).json({ message: "Use at least 8 characters for your password." });

  const users = await readUsers();
  if (users.some((user) => user.email === email)) return res.status(409).json({ message: "An account already exists for this email. Please sign in instead." });

  const now = new Date().toISOString();
  const user = { id: crypto.randomUUID(), name, email, authProvider:"password", passwordHash: hashPassword(password), createdAt: now, lastLoginAt: now };
  users.push(user);
  await writeUsers(users);
  return res.status(201).json({ user: publicUser(user), token: await createSession(user,res), message: "Your account is ready." });
}));

app.post("/api/auth/login", mutation(async (req, res) => {
  const email = textField(req.body?.email).trim().toLowerCase();
  const password = textField(req.body?.password);
  const users = await readUsers();
  const user = users.find((item) => item.email === email);
  if (!user || user.disabled || !passwordMatches(password, user.passwordHash)) return res.status(401).json({ message: "Email or password is incorrect." });
  user.lastLoginAt = new Date().toISOString();
  await writeUsers(users);
  return res.json({ user: publicUser(user), token: await createSession(user,res), message: `Welcome back, ${user.name.split(" ")[0]}.` });
}));

app.get("/api/auth/me", async (req, res) => {
  const user = await currentUser(req);
  if (!user) return res.status(401).json({ message: "Your session has ended. Please sign in again." });
  return res.json({ user: publicUser(user) });
});

app.get("/api/auth/session", async (req, res) => {
  const user = await currentUser(req);
  res.json({ user: user ? publicUser(user) : null });
});

app.post("/api/auth/logout", mutation(async (req, res) => {
  const token = sessionToken(req);
  const sessions = await read("sessions", {});
  delete sessions[tokenKey(token)];
  await write("sessions", sessions);
  res.clearCookie("ti_session",{path:"/"});return res.status(204).end();
}));

app.get("/api/destinations", async (req, res) => {
  const query = String(req.query.q || "").trim().toLowerCase();
  const category = String(req.query.category || "").trim().toLowerCase();
  const results = (await visible("destinations")).filter((destination) => {
    const searchable = `${destination.name} ${destination.location} ${destination.category}`.toLowerCase();
    return (!query || searchable.includes(query)) && (!category || destination.category.toLowerCase() === category);
  }).map(formatDestination);
  res.json({ count: results.length, destinations: results });
});

app.get("/api/destinations/:id", async (req, res) => {
  const destination = (await visible("destinations")).find((item) => item.id === Number(req.params.id));
  if (!destination) return res.status(404).json({ message: "Destination not found." });
  return res.json({ destination: formatDestination(destination) });
});

app.post("/api/recommendations", async (req, res) => {
  const { interests = [], budget } = req.body || {};
  if (!Array.isArray(interests) || interests.length > 20 || interests.some(i => !shortText(i, 80)) || (budget != null && (!validNumber(budget) || Number(budget) < 0))) return res.status(422).json({ message: "Choose valid interests and a nonnegative budget." });
  const requested = interests.join(" ").toLowerCase();
  const recommendations = (await visible("destinations"))
    .filter((destination) => budget == null || destination.price <= Number(budget))
    .sort((a, b) => Number(requested.includes(a.category.toLowerCase())) - Number(requested.includes(b.category.toLowerCase())))
    .reverse()
    .slice(0, 3)
    .map(formatDestination);
  res.json({ recommendations, message: recommendations.length ? "Explore these destinations within your preferences." : "No destinations match this budget." });
});

app.post("/api/bookings", mutation(async (req, res) => {
  const { destinationId, travellers = 2, month, stayStyle = "Boutique comfort" } = req.body || {};
  const destination = (await visible("destinations")).find((item) => item.id === Number(destinationId));
  const travellerCount = Number(travellers);
  if (!destination) return res.status(422).json({ message: "Choose a valid destination." });
  if (!validNumber(travellers) || !Number.isInteger(travellerCount) || travellerCount < 1 || travellerCount > 12) return res.status(422).json({ message: "Travellers must be between 1 and 12." });
  if ((month != null && month !== "" && !(typeof month === "string" && /^\d{4}-(0[1-9]|1[012])$/.test(month))) || !shortText(stayStyle, 80)) return res.status(422).json({ message: "Choose a valid month and stay style." });
  const booking = {
    reference: "TI-" + crypto.randomUUID().toUpperCase(),
    destination: destination.name,
    destinationId: destination.id,
    travellers: travellerCount,
    month: month || "Flexible dates",
    stayStyle,
    total: destination.price * travellerCount,
    currency: "INR",
    status: "demo inquiry",
    createdAt: new Date().toISOString(),
  };
  await write("bookings", [...await read("bookings", []), booking]);
  return res.status(201).json({ booking, message: "Demo inquiry recorded. No supplier reservation or payment." });
}));

app.locals.generateContent = async (options) => {
  const { GoogleGenAI } = require("@google/genai");
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY, httpOptions: { timeout: 35000 } });
  return ai.models.generateContent(options);
};

app.post("/api/trip", async (req, res) => {
  const { destination, days, budget, travelType, interests = [] } = req.body || {};
  if ((travelType != null && !shortText(travelType, 80)) || (budget != null && (!validNumber(budget) || Number(budget) < 0 || Number(budget) > 100000000)) || !shortText(destination, 120) || !Array.isArray(interests) || interests.length > 20 || interests.some(i => !shortText(i, 80)) || !validNumber(days) || !Number.isInteger(Number(days)) || Number(days) < 1 || Number(days) > 21) {
    return res.status(422).json({ success: false, message: "Destination and 1–21 travel days are required." });
  }

  if (req.body.travelDate != null && req.body.travelDate !== "" && !calendarDate(req.body.travelDate)) return res.status(422).json({ message: "Enter a valid departure date." });
  if(["origin","transport","accommodation"].some(k=>req.body[k]!=null && !shortText(req.body[k],120)) || (req.body.travellers!=null && (!validNumber(req.body.travellers) || !Number.isInteger(Number(req.body.travellers)) || Number(req.body.travellers)<1 || Number(req.body.travellers)>12)))return res.status(422).json({message:"Check origin, preferences and traveler count."});
  if (!process.env.GEMINI_API_KEY) {
    return res.json({ success: true, fallback: true, trip: await offline({ ...req.body, days: Number(days) }) });
  }

  try {
    const response = await req.app.locals.generateContent({ model: process.env.GEMINI_MODEL || "gemini-flash-latest", config:{responseMimeType:"application/json"}, contents: `Create a ${days}-day India itinerary for ${destination}. Budget: ₹${budget || "flexible"}. Travel type: ${travelType || "leisure"}. Interests: ${interests.join(", ")}. Preferences: ${JSON.stringify({origin:req.body.origin,date:req.body.travelDate,group:req.body.travellers,transport:req.body.transport,stay:req.body.accommodation})}. Return JSON with days [{day,activities:[morning,afternoon,evening,daily INR estimate]}], hotel {name,address}, restaurants [{name,address}], estimatedCostINR (integer group total), tips (array of strings including transport, packing list and INR breakdown). Keep activities under 160 characters. All prices are estimates.` });
    const text = (typeof response.text === "function" ? response.text() : response.text).replace(/```json|```/g, "").trim();
    const trip = JSON.parse(text);
    res.json({ success: true, trip: await providerItinerary(trip, { ...req.body, days: Number(days) }) });
  } catch {
    console.warn("Trip generation unavailable. Using the starter itinerary.");
    res.json({ success: true, fallback: true, trip: await offline({ ...req.body, days: Number(days) }) });
  }
});

app.post("/api/contact", mutation(async (req, res) => {
  const { name, email, topic, message } = req.body || {};
  if (!shortText(name, 80) || !validEmail(email) || !shortText(topic, 80) || !shortText(message, 3000)) return res.status(422).json({ message: "Enter a name, valid email, topic and message of up to 3000 characters." });
  await write("messages", [...await read("messages", []), { id: crypto.randomUUID(), name, email, topic, message, createdAt: new Date().toISOString() }]);
  res.status(201).json({ message: "Message recorded." });
}));
app.use("/api",(_req,res)=>res.status(404).json({message:"API route not found."}));
const dist=path.join(__dirname,"../client/dist");
const publicPages = ["/", "/explore", "/packages", "/blog", "/about", "/contact", "/privacy", "/terms", "/hotels", "/restaurants", "/trip-planner", "/credits"];
const appPages = new Set([...publicPages, "/dashboard", "/wishlist", "/admin", "/booking", "/auth", "/register", "/login", "/forgot-password", "/reset-password"]);
app.get("/sitemap.xml",async (_req,res)=>{
  const base=new URL(origin).origin;
  const urls=[...publicPages,...(await visible("destinations")).map(d=>"/destination/"+d.id),...(await visible("packages")).map(p=>"/packages/"+p.id),...(await visible("blogs")).map(b=>"/blog/"+b.id)];
  res.type("application/xml").send('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(u=>"<url><loc>"+base+u+"</loc></url>").join("")+"</urlset>");
});
app.use(express.static(dist,{index:false}));
app.get(/^(?!.*\.[\w]+$).*/,async (req,res,next)=>{
  const route = req.path.replace(/\/$/, "") || "/";
  const match = /^\/(destination|packages|blog)\/(\d+)$/.exec(route);
  const collection = { destination: "destinations", packages: "packages", blog: "blogs" };
  const found = appPages.has(route) || /^\/(booking|trip-planner)\/[^/]+$/.test(route) || (match && (await visible(collection[match[1]])).some(row => row.id === Number(match[2])));
  res.status(found ? 200 : 404).sendFile(path.join(dist,"index.html"), err => { if (err) next(err.code === "ENOENT" ? undefined : err); });
});
app.use((_req, res) => res.status(404).json({ message: "Route not found." }));
app.use((err, _req, res, _next) => {
  if (err.status === 400 || err.status === 413) return res.status(err.status).json({ message: "Invalid or oversized JSON request." });
  console.error("TravelIndia request failed", err.name);
  res.status(500).json({ message: "Something went wrong. Please try again." });
});

async function start() {
  await require("./storage").initialize();
  await require("./seed").seed();
  const host = process.env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1";
  const server = app.listen(Number(PORT), host, (error) => {
    if (error) {
      if (error.code === "EADDRINUSE") {
        console.error(`Port ${PORT} is already in use. If TravelIndia is already running, use the existing server. To restart it, press Ctrl+C in its terminal first.`);
      } else {
        console.error(`TravelIndia API could not listen on ${host}:${PORT} (${error.code || error.message}).`);
      }
      process.exitCode = 1;
      void require("./storage").close();
      return;
    }
    console.log("TravelIndia API listening on port " + server.address().port);
  });
}
if (require.main === module) start().catch(()=>{console.error("Database startup failed. Verify DATABASE_URL and connectivity.");process.exitCode=1;require("./storage").close();});
module.exports = app;
module.exports.start = start;
