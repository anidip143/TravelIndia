const { test, before, after } = require("node:test");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "travelindia-portal-"));
process.env.DATA_DIR = dir;
process.env.GEMINI_API_KEY = "";
process.env.SMTP_URL = "";
const { read, write } = require("./storage");
const { issueReset } = require("./portal");
let server, base, user, admin;
async function api(route, method = "GET", body, token = user) {
  const r = await fetch(base + "/api" + route, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + (token || ""),
    },
    body: JSON.stringify(body),
  });
  return { status: r.status, body: await r.json() };
}
let cleanup;
before(async () => {
  cleanup = await require("./test-database").isolatedDatabase();
  await require("./storage").initialize();
  await require("./seed").seed();
  const app = require("./index");
  server = app.listen(0, "127.0.0.1");
  await require("node:events").once(server, "listening");
  base = "http://127.0.0.1:" + server.address().port;
  const register = async (email) =>
    (
      await api("/auth/register", "POST", {
        name: "Demo traveler",
        email,
        password: "test-only-pass",
        role: "admin",
      })
    ).body.token;
  user = await register("traveler@example.test");
  admin = await register("operator@example.test");
  await write(
    "users",
    (await read("users", [])).map((u) => ({
      ...u,
      role: u.email.startsWith("operator") ? "admin" : "traveler",
    })),
  );
});
after(async () => {
  await new Promise((r) => server.close(r));
  await require("./storage").close(); await cleanup();
  fs.rmSync(dir, { recursive: true, force: true });
});
test("authorized admin can publish, edit and archive content; public registration cannot grant admin", async () => {
  assert.equal((await api("/admin")).status, 403);
  assert.equal((await api("/admin", "GET", undefined, "")).status, 401);
  const dashboard = await api("/admin", "GET", undefined, admin);
  assert.equal(dashboard.status, 200);
  assert.ok(!JSON.stringify(dashboard.body).includes("passwordHash"));
  const review = {
    name: "Guide reader",
    city: "Delhi",
    text: "Sample review",
    published: true,
    sample: true,
  };
  const created = await api("/admin/reviews", "POST", review, admin);
  assert.equal(created.status, 201);
  const route = "/admin/reviews/" + created.body.id;
  assert.equal(
    (await api(route, "PATCH", { text: "Edited sample" }, admin)).status,
    200,
  );
  assert.ok(
    (await api("/content")).body.reviews.some(
      (r) => r.text === "Edited sample",
    ),
  );
  await api(route, "PATCH", { archived: true }, admin);
  assert.ok(
    !(await api("/content")).body.reviews.some((r) => r.id === created.body.id),
  );
});
test("admin destination deletion protects references and never reuses a deleted guide URL", async () => {
  const source = (await api("/destinations")).body.destinations[0];
  const make = (name) => api("/admin/destinations", "POST", { ...source, name }, admin);
  const added = await make("Temporary guide");
  assert.equal(added.status, 201);
  const id = added.body.id;
  const route = "/admin/destinations/" + id;
  assert.equal((await api(route, "DELETE")).status, 403);
  assert.equal((await api("/planner/favorites/" + id, "PUT", { saved: true })).status, 200);
  assert.equal((await api(route, "DELETE", undefined, admin)).status, 409);
  await api("/planner/favorites/" + id, "PUT", { saved: false });
  const saved = await api("/planner/trips", "POST", {
    title: "Temporary itinerary", days: [{ destinationId: id, activities: [] }],
    expenses: [], budgetPaise: 0,
  });
  assert.equal(saved.status, 201);
  assert.equal((await api(route, "DELETE", undefined, admin)).status, 409);
  await api("/planner/trips/" + saved.body.trip.id, "DELETE", { version: saved.body.trip.version });
  assert.equal((await api(route, "DELETE", undefined, admin)).status, 200);
  assert.equal((await api("/destinations/" + id)).status, 404);
  const subsequent = await make("Next guide");
  assert.ok(subsequent.body.id > id);
  const pkg = (await api("/content")).body.packages[0];
  assert.equal((await api("/admin/destinations/" + pkg.destinationId, "DELETE", undefined, admin)).status, 409);
});
test("demo booking is priced on server, owner scoped, retry safe and cancellable", async () => {
  const p = (await api("/content")).body.packages[0],
    start = "2099-04-02",
    end = new Date(Date.parse(start) + (p.duration - 1) * 86400000)
      .toISOString()
      .slice(0, 10);
  const details = {
    packageId: p.id,
    start,
    end,
    travellers: 2,
    lead: "Test traveler",
    email: "test@example.test",
    requestId: "one-request",
    total: 1,
  };
  const b = await api("/reservations", "POST", details);
  assert.equal(b.status, 201);
  assert.equal(b.body.booking.total, p.price * 2);
  assert.equal(
    (await api("/reservations", "POST", details)).body.booking.reference,
    b.body.booking.reference,
  );
  assert.equal((await api("/reservations", "POST", { ...details, travellers: 3 })).status, 409);
  const route = "/reservations/" + b.body.booking.reference;
  assert.equal((await api(route, "PATCH", {}, admin)).status, 404);
  assert.equal(
    (await api(route, "PATCH", {})).body.booking.status,
    "cancelled",
  );
  assert.equal(
    (
      await api("/reservations", "POST", {
        ...details,
        requestId: "bad",
        start: "bad",
      })
    ).status,
    422,
  );
});
test("archived guides remain editable on saved days and cannot be added to new days", async () => {
  const source = (await api("/destinations")).body.destinations[0];
  const {id} = (await api("/admin/destinations", "POST", { ...source, name: "Archived test guide" }, admin)).body;
  const draft = {title: "Archive check", days: [{destinationId: id, activities: []}], expenses: [], budgetPaise: 0};
  const saved = (await api("/planner/trips", "POST", draft)).body.trip;
  assert.equal((await api("/admin/destinations/" + id, "PATCH", {archived: true}, admin)).status, 200);
  assert.equal((await api("/planner/trips", "POST", draft)).status, 422);
  const url = "/planner/trips/" + saved.id;
  assert.equal((await api(url, "PUT", {...saved, days: [...saved.days, saved.days[0]]})).status, 422);
  assert.equal((await api(url, "PUT", {...saved, title: "Edited"})).status, 200);
});
test("input errors are actionable and admin operations require an explicit change", async () => {
  const badAccount = {name: "Reader", email: "reader@example.test", password: ["example-password"]};
  assert.equal((await api("/auth/register","POST",badAccount)).status,422);
  assert.equal((await api("/trip","POST",{destination:"Jaipur", days:3, travelDate:"2026-02-30"})).status,422);
  assert.equal((await api("/newsletter","POST",{email:55})).status,422);
  assert.equal((await api("/recommendations","POST",{budget:0})).body.recommendations.length,0);
  assert.equal((await api("/contact","POST",{name:"Reader",topic:"Travel",email:"reader@example.test",message:"Question"})).status,201);
  assert.equal((await api("/newsletter","POST",{email:"reader@example.test"})).status,200);
  const data = (await api("/admin","GET",undefined,admin)).body.data;
  for (const key of ["messages","subscribers"]) {
    const path = "/admin/" + key + "/" + data[key][0].id;
    assert.equal((await api(path,"PATCH",{unrelated:true},admin)).status,422);
  }
  assert.equal((await api("/health")).body.ok,true);
});
test("provider output is validated, estimates stay separate from the budget and failures use the guide", async t => {
  const app = require("./index");
  const input = { destination:"Jaipur", days:1, budget:250, travelDate:"2099-03-15" };
  const data = { days:[{activities:["Morning walk","Museum","Market"]}], hotel:{name:"Guesthouse",address:"Old city"},
    restaurants:[{name:"Cafe",address:"Market"}],tips:["Confirm local hours."],estimatedCostINR:4000 };
  const original = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = "local-fixture";
  try {
    const provider = t.mock.method(app.locals,"generateContent",async () => ({text:JSON.stringify(data)}));
    const live = (await api("/trip","POST",input)).body;
    assert.deepEqual(live.trip.days[0].activities, data.days[0].activities);
    assert.equal(live.trip.budgetPaise,25000);
    assert.equal(live.trip.budget,"INR 4,000");
    provider.mock.mockImplementation(async () => ({text:JSON.stringify({...data, days:[]})}));
    assert.equal((await api("/trip","POST",input)).body.fallback,true);
    provider.mock.mockImplementation(async () => {throw Error("fixture outage");});
    const fallback = (await api("/trip","POST",input)).body;
    assert.equal(fallback.fallback,true);
    assert.notEqual(fallback.trip.budget, "INR 250");
  } finally { process.env.GEMINI_API_KEY = original; }
});
test("production config requires an HTTPS origin and supports a trailing slash", () => {
  const { clientOrigin } = require("./config");
  assert.equal(clientOrigin("https://travel.example/",true),"https://travel.example");
  for (const value of ["", "http://travel.example", "https://travel.example/admin"]) assert.throws(() => clientOrigin(value, true));
});
test("operator promotion invalidates previous sign-ins and pre-promotion recovery links", async () => {
  const credentials = { email:"new-operator@example.test", password:"operator-test-password" };
  const created = (await api("/auth/register","POST",{name:"New operator",...credentials})).body;
  const reset = await issueReset(created.user.id);
  require("node:child_process").execFileSync(process.execPath, ["operator.js","promote",credentials.email],
    {cwd:__dirname, env:process.env, stdio:"ignore"});
  assert.equal((await api("/admin","GET",undefined,created.token)).status,401);
  assert.equal((await api("/auth/reset","POST",{token:reset,password:"updated-test-password"})).status,422);
  const login = (await api("/auth/login","POST",credentials)).body;
  assert.equal((await api("/admin","GET",undefined,login.token)).status,200);
});
test("recovery revokes sessions, expires single-use tokens and permits login with new password", async () => {
  const u = (await read("users", [])).find((u) => u.email === "traveler@example.test"),
    expired = await issueReset(u.id);
  const resets = await read("resets", {});
  resets[require("node:crypto").createHash("sha256").update(expired).digest("hex")].until = Date.now() - 1;
  await write("resets", resets);
  assert.equal((await api("/auth/reset","POST",{token:expired,password:"expired-test-password"})).status,422);
  const token = await issueReset(u.id);
  assert.equal(
    (await api("/auth/reset", "POST", { token, password: "replacement-pass" }))
      .status,
    200,
  );
  assert.equal((await api("/account")).status, 401);
  assert.equal(
    (await api("/auth/reset", "POST", { token, password: "another-pass" }))
      .status,
    422,
  );
  assert.equal(
    (
      await api("/auth/login", "POST", {
        email: u.email,
        password: "replacement-pass",
      })
    ).status,
    200,
  );
});
test("requests with an unrecognized browser origin cannot mutate cookie-backed state", async () => {
  const r = await fetch(base + "/api/newsletter", {
    method: "POST",
    headers: {
      Origin: "https://other.example",
      "Content-Type": "application/json",
    },
    body: '{"email":"test@example.test"}',
  });
  assert.equal(r.status, 403);
});
test("Google requests bind verified identities to a single-use browser challenge and cookie session", async t => {
  const app = require("./index");
  const original = process.env.GOOGLE_CLIENT_ID;
  t.after(() => { if(original === undefined) delete process.env.GOOGLE_CLIENT_ID; else process.env.GOOGLE_CLIENT_ID = original; });
  process.env.GOOGLE_CLIENT_ID = "fixture.apps.googleusercontent.com";
  const origin = new URL(process.env.CLIENT_URL || "http://localhost:5173").origin;
  const url = base + "/api/auth/google";
  async function challenge() {
    const response = await fetch(url);
    const {nonce} = await response.json();
    return {nonce,cookie:response.headers.get("set-cookie").split(";")[0]};
  }
  let flow = await challenge();
  const claims = {iss:"https://accounts.google.com", aud:process.env.GOOGLE_CLIENT_ID, sub:"google-fixture",
    iat:Math.floor(Date.now()/1000), exp:Math.floor(Date.now()/1000)+3600, email_verified:true, email:"google@example.test", name:"Google Traveler"};
  let override = {};
  const provider=t.mock.method(app.locals,"verifyGoogle",async () => ({...claims,nonce:flow.nonce,...override}));
  const submit = (cookie=flow.cookie) => fetch(url,{method:"POST",headers:{Origin:origin,Cookie:cookie,"Content-Type":"application/json"},body:JSON.stringify({credential:"fixture"})});
  assert.equal((await submit("")).status,401);
  provider.mock.mockImplementationOnce(async () => {throw Error("Invalid provider signature");});
  assert.equal((await submit()).status,401);
  for(const invalid of [{nonce:"wrong"},{email_verified:false},{aud:"another-client"},{azp:"another-client"},{exp:1},{iss:"other"}]){
    override=invalid; assert.equal((await submit()).status,401);
  }
  override={email:"traveler@example.test"};
  assert.equal((await submit()).status,409);
  override={};
  const first=await submit();
  assert.equal(first.status,200);
  const result=await first.json();
  assert.equal(result.user.role,"traveler");
  assert.equal(result.token,undefined);
  const session=first.headers.getSetCookie().find(value=>value.startsWith("ti_session="));
  assert.match(session,/HttpOnly/);
  const me=await fetch(base+"/api/auth/me",{headers:{Cookie:session.split(";")[0]}});
  assert.equal((await me.json()).user.id,result.user.id);
  assert.equal((await submit()).status,401);
  flow=await challenge();
  assert.equal((await (await submit()).json()).user.id,result.user.id);
  await write("users",(await read("users",[])).map(u=>u.id===result.user.id?{...u,disabled:true}:u));
  flow=await challenge();
  assert.equal((await submit()).status,403);
});
