const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { fork, spawnSync } = require("node:child_process");
const { once } = require("node:events");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "travelindia-test-"));
process.env.DATA_DIR=dir;
let child, url, token, other;
async function start() {
  child = fork(path.join(__dirname, "index.js"), [], { silent: true, env: { ...process.env, PORT: "0", DATA_DIR: dir, GEMINI_API_KEY: "" } });
  for await (const line of require("node:readline").createInterface({ input: child.stdout })) {
    const port = line.match(/listening on port (\d+)/);
    if (port) { url = "http://127.0.0.1:" + port[1]; return; }
  }
  throw new Error("Test API failed to start");
}
async function stop() {
  const ended = once(child, "exit");
  child.kill();
  await ended;
}
async function call(route, method = "GET", body, bearer = token) {
  const response = await fetch(url + "/api/" + route, { method, headers: { "Content-Type": "application/json", Authorization: "Bearer " + bearer }, body: JSON.stringify(body) });
  return { status: response.status, ...await response.json() };
}
const base = { title: "Jaipur", days: Array.from({ length: 3 }, () => ({ destinationId: 4, activities: [] })), budgetPaise: 500000, expenses: [] };
let cleanup;
before(async () => {
  cleanup = await require("./test-database").isolatedDatabase();
  await start();
  async function register(email) {
    const account = await call("auth/register", "POST", { name: "Test Traveller", email, password: "example-test-password" });
    assert.equal(account.status, 201);
    return account.token;
  }
  token = await register("one@example.test");
  other = await register("two@example.test");
});
after(async () => { await stop(); await require("./storage").close(); await cleanup(); fs.rmSync(dir, { recursive: true, force: true }); });
test("starting a second API reports the occupied port and leaves the running API healthy", async () => {
  const port = new URL(url).port;
  const second = spawnSync(process.execPath, [path.join(__dirname, "index.js")], {
    env: { ...process.env, PORT: port, DATA_DIR: path.join(dir, "second-server") },
    encoding: "utf8",
    timeout: 10000,
    windowsHide: true,
  });
  assert.ifError(second.error);
  assert.equal(second.status, 1);
  assert.ok(second.stderr.includes(`Port ${port} is already in use.`), second.stderr);
  assert.doesNotMatch(second.stderr, /TypeError/);
  assert.equal((await call("health")).ok, true);
});
test("Jaipur itinerary, edits, session, bookmarks and exact category totals survive a process restart", async () => {
  const search = await call("destinations?q=Jaipur&category=Historical");
  assert.deepEqual(search.destinations.map(d => d.id), [4]);
  await call("planner/favorites/4", "PUT", { saved: true });
  const created = await call("planner/trips", "POST", base);
  assert.equal(created.status, 201);
  const trip = created.trip;
  const route = "planner/trips/" + trip.id;
  trip.days[0].activities.push("Amber Fort");
  trip.days[1].activities.push("City Palace");
  trip.expenses = [{ label: "Entry", category: "Activities", paise: 25050 }, { label: "Lunch", category: "Food", paise: 12025 }];
  const updated = await call(route, "PUT", trip);
  assert.equal(updated.status, 200);
  updated.trip.days[0].activities[0] = "Amber Fort at sunrise";
  assert.equal((await call(route, "PUT", updated.trip)).status, 200);
  assert.equal((await call(route, "PUT", updated.trip)).status, 409);
  await stop(); await start();
  const reopened = await call(route);
  assert.equal(reopened.status, 200);
  assert.deepEqual(reopened.trip.days, updated.trip.days);
  assert.deepEqual(reopened.budget, { total: 37075, byCategory: { Activities: 25050, Food: 12025 } });
  assert.deepEqual((await call("planner")).favorites, [4]);
  assert.equal((await call(route, "GET", undefined, other)).status, 404);
  assert.equal((await call(route, "PUT", reopened.trip, other)).status, 404);
  assert.deepEqual((await call("planner", "GET", undefined, other)).trips, []);
});
test("planner rejects anonymous access and invalid day, activity, budget and expense inputs", async () => {
  assert.equal((await call("planner", "GET", undefined, "")).status, 401);
  for (const change of [{ title: " " }, { days: [] }, { days: [{ destinationId: 300, activities: [] }] }, { days: [{ destinationId: 4, activities: [" "] }] }, { budgetPaise: -1 }, { expenses: [{ label: "x", category: "Food", paise: 1.5 }] }]) {
    assert.equal((await call("planner/trips", "POST", { ...base, ...change })).status, 422);
  }
});
test("INR budget adds multiple expenses in the same category using integer paise", () => {
  const { budget } = require("./planner");
  assert.deepEqual(budget([{ category: "Food", paise: 10 }, { category: "Food", paise: 20 }]), { total: 30, byCategory: { Food: 30 } });
});
test("starter itinerary works with no Gemini key", async () => {
  const result = await call("trip", "POST", { destination: "Jaipur", days: 3 });
  assert.equal(result.fallback, true);
  assert.equal(result.trip.days.length, 3);
});
