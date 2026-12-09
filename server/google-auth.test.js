const { before, after, test } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const storage = require("./storage");
const { isolatedDatabase } = require("./test-database");

const origin = "https://travelindia.example";
const audience = "browser-fixture.apps.googleusercontent.com";
const claimsByToken = new Map();
let base, server, cleanup;
before(async () => {
  cleanup = await isolatedDatabase();
  await storage.initialize();
  Object.assign(process.env, {NODE_ENV:"production", CLIENT_URL:origin, GOOGLE_CLIENT_ID:audience});
  const app = require("./index");
  app.locals.verifyGoogle = async (credential, expectedAudience) => {
    assert.equal(expectedAudience, audience);
    if (!claimsByToken.has(credential)) throw Error("Invalid test signature");
    return claimsByToken.get(credential);
  };
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  base = "http://127.0.0.1:" + server.address().port + "/api/auth";
});
after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  await storage.close();
  if (cleanup) await cleanup();
});
function post(route, body, cookie = "", from = origin) {
  return fetch(base + route, {method:"POST",headers:{Origin:from,Cookie:cookie,"Content-Type":"application/json","X-Session-Mode":"cookie"},body:JSON.stringify(body)});
}
function cookieFrom(response, prefix) {
  const raw = response.headers.getSetCookie().find(v => v.startsWith(prefix));
  assert.ok(raw);
  assert.match(raw, /HttpOnly/);
  assert.match(raw, /Secure/);
  return raw.split(";")[0];
}
async function begin() {
  const response = await fetch(base+"/google");
  assert.equal(response.status,200);
  const {nonce, clientId} = await response.json();
  assert.equal(clientId,audience);
  return {nonce,cookie:cookieFrom(response,"__Host-ti_g_")};
}
function sign(flow, subject, extra = {}) {
  const credential = require("node:crypto").randomUUID();
  const now = Math.floor(Date.now()/1000);
  claimsByToken.set(credential,{nonce:flow.nonce,iss:"https://accounts.google.com",aud:audience,iat:now,exp:now+3600,
    sub:subject,email_verified:true,email:subject+"@example.test",name:"Google Traveler",picture:"https://lh3.googleusercontent.com/picture",...extra});
  return {credential};
}
const me = cookie => fetch(base+"/me",{headers:{Cookie:cookie}});

test("concurrent Google sign-ins share one traveler; each challenge and the session are independently revocable", async () => {
  const first = await begin(), second = await begin();
  const cookies = first.cookie + "; " + second.cookie;
  const credentials = [sign(first,"new"),sign(second,"new")];
  const responses = await Promise.all(credentials.map(body=>post("/google",body,cookies)));
  const users = await Promise.all(responses.map(async r => {assert.equal(r.status,200); const data=await r.json(); assert.equal(data.token,undefined); return data.user;}));
  assert.equal(users[0].id,users[1].id);
  assert.equal(users[0].role,"traveler");
  const saved = (await storage.read("users",[])).filter(u=>u.googleSubject==="new");
  assert.equal(saved.length,1);
  assert.equal(saved[0].authProvider,"google");
  assert.equal(saved[0].passwordHash,undefined);
  assert.ok(saved[0].lastLoginAt && saved[0].profilePicture);
  assert.equal((await post("/google",credentials[0],cookies)).status,401);
  const cookie = cookieFrom(responses[0],"ti_session=");
  assert.equal((await (await me(cookie)).json()).user.id,users[0].id);
  assert.equal((await post("/logout",{},cookie)).status,204);
  assert.equal((await me(cookie)).status,401);
  assert.equal((await post("/login",{email:saved[0].email,password:"wrong-password"})).status,401);
});

test("linking requires the existing password, a bound single-use proof, and preserves the owner and role", async () => {
  const password="owner-pass-2026", email="owner@example.test";
  const registration=await post("/register",{email,password,name:"Original owner"});
  const {user}=await registration.json();
  await storage.write("users",(await storage.read("users",[])).map(u=>u.id===user.id?{...u,role:"admin"}:u));
  const ownerCookie=cookieFrom(registration,"ti_session=");
  const flow=await begin(), token=sign(flow,"linked-owner",{email});
  const result=await post("/google",token,flow.cookie);
  assert.equal(result.status,200);
  assert.equal(result.headers.get("set-cookie"),null);
  const pending=await result.json();
  assert.equal(pending.linkRequired,true);
  assert.equal(pending.user,undefined);
  assert.equal((await post("/google",token,flow.cookie)).status,401);
  const body={challengeId:pending.challengeId,password};
  assert.equal((await post("/google/link",body)).status,401);
  assert.equal((await post("/google/link",body,flow.cookie,"https://other.example")).status,403);
  assert.equal((await post("/google/link",{...body,password:"incorrect"},flow.cookie)).status,401);
  assert.equal((await storage.read("users",[])).find(u=>u.id===user.id).googleSubject,undefined);
  const linked=await post("/google/link",body,flow.cookie);
  const confirmed=(await linked.json()).user;
  assert.equal(confirmed.id,user.id);
  assert.equal(confirmed.role,"admin");
  assert.equal(confirmed.name,"Original owner");
  assert.ok(cookieFrom(linked,"ti_session="));
  assert.equal((await post("/google/link",body,flow.cookie)).status,401);
  assert.equal((await me(ownerCookie)).status,200);
  assert.equal((await post("/login",{email,password})).status,200);
  const returning=await begin();
  const again=await post("/google",sign(returning,"linked-owner",{email:"renamed@example.test"}),returning.cookie);
  assert.equal((await again.json()).user.id,user.id);
  const conflict=await begin();
  assert.equal((await post("/google",sign(conflict,"different",{email}),conflict.cookie)).status,409);
});

test("rejects an unverified token, invalid claims, wrong origin, missing verifier and expired server challenge", async () => {
  const flow=await begin();
  const token=sign(flow,"reject");
  assert.equal((await post("/google",token,flow.cookie,"https://other.example")).status,403);
  assert.equal((await post("/google",token)).status,401);
  assert.equal((await post("/google",{credential:"invalid"},flow.cookie)).status,401);
  for(const override of [{aud:"wrong"},{azp:"wrong"},{iss:"other"},{email_verified:false},{exp:1},{sub:""},{iat:1},{nonce:"invalid"}]){
    assert.equal((await post("/google",sign(flow,"reject",override),flow.cookie)).status,401);
  }
  const rows=await storage.read("google-challenges",{});
  rows[flow.nonce].until=Date.now()-1;
  await storage.write("google-challenges",rows);
  assert.equal((await post("/google",token,flow.cookie)).status,401);
});

test("preserves previously associated Google accounts and rejects disabled accounts", async () => {
  const legacy={id:"legacy-id",name:"Saved name",email:"old@example.test",googleSubject:"legacy-sub",role:"traveler",createdAt:"2025-01-01"};
  await storage.write("users",[...await storage.read("users",[]),legacy]);
  const first=await begin();
  const response=await post("/google",sign(first,legacy.googleSubject),first.cookie);
  assert.equal((await response.json()).user.id,legacy.id);
  await storage.write("users",(await storage.read("users",[])).map(u=>u.id===legacy.id?{...u,disabled:true}:u));
  const next=await begin();
  assert.equal((await post("/google",sign(next,legacy.googleSubject),next.cookie)).status,403);
});

test("discovery disables Google when its server client ID is missing",async()=>{
  delete process.env.GOOGLE_CLIENT_ID;
  try { assert.deepEqual(await (await fetch(base+"/google")).json(),{enabled:false}); }
  finally { process.env.GOOGLE_CLIENT_ID=audience; }
});
