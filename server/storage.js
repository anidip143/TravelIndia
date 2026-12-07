const { Pool } = require("pg");
const { AsyncLocalStorage } = require("node:async_hooks");
const context = new AsyncLocalStorage();
let pool;
function database() {
  if (!process.env.DATABASE_URL) throw Error("Configure DATABASE_URL in server/.env.");
  if (!pool) {
    pool = new Pool({connectionString: process.env.DATABASE_URL, max: 5, connectionTimeoutMillis: 10000});
    pool.on("error", () => console.error("Idle PostgreSQL connection lost."));
  }
  return pool;
}
function connection() { return context.getStore() || database(); }
async function transaction(work) {
  if (context.getStore()) return work();
  const client = await database().connect();
  try {
    await client.query("BEGIN");
    // Collection documents are read-modify-written together across routes and CLI processes.
    await client.query("SELECT pg_advisory_xact_lock(82743051)");
    const result = await context.run(client, work);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally { client.release(); }
}
async function initialize() {
  await transaction(() => connection().query("CREATE TABLE IF NOT EXISTS collections (name text PRIMARY KEY, document jsonb NOT NULL)"));
}
async function read(name, fallback) {
  const {rows} = await connection().query("SELECT document FROM collections WHERE name=$1",[name]);
  return rows.length ? rows[0].document : fallback;
}
async function collectionNames() {
  const {rows} = await connection().query("SELECT name FROM collections");
  return rows.map(row => row.name);
}
async function write(name, value) {
  await transaction(() => connection().query("INSERT INTO collections(name,document) VALUES($1,$2::jsonb) ON CONFLICT(name) DO UPDATE SET document=excluded.document",[name,JSON.stringify(value)]));
}
async function plannerUsesDestination(id) {
  const {rowCount} = await connection().query("SELECT 1 FROM collections WHERE name LIKE 'planner-%' AND (document @> $1::jsonb OR document @> $2::jsonb) LIMIT 1",[JSON.stringify({favorites:[id]}),JSON.stringify({trips:[{days:[{destinationId:id}]}]})]);
  return rowCount > 0;
}
async function healthy() {
  try { await connection().query("SELECT 1 FROM collections LIMIT 1"); return true; } catch { return false; }
}
async function close() { if (pool) await pool.end(); pool = undefined; }

// Delay HTTP acknowledgement until the database commits.
function mutation(handler) {
  return async (req,res) => {
    let send;
    const reply = Object.create(res);
    reply.status = code => {res.status(code); return reply;};
    reply.json = body => {send = () => res.json(body);};
    reply.end = () => {send = () => res.end();};
    const cookies = [];
    reply.cookie = (...args) => cookies.push(() => res.cookie(...args));
    reply.clearCookie = (...args) => cookies.push(() => res.clearCookie(...args));
    await transaction(() => handler(req,reply));
    for (const apply of cookies) apply();
    return send();
  };
}
module.exports = {initialize,read,write,transaction,healthy,plannerUsesDestination,collectionNames,close,mutation};
