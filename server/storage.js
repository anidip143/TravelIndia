const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const directory = process.env.DATA_DIR || path.join(__dirname, "data");
fs.mkdirSync(directory, { recursive: true });
const db = new DatabaseSync(path.join(directory, "travelindia.sqlite"));
db.exec(
  "PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS collections (name TEXT PRIMARY KEY, document TEXT NOT NULL CHECK(json_valid(document)))",
);
const get = db.prepare("SELECT document FROM collections WHERE name=?");
const put = db.prepare(
  "INSERT INTO collections VALUES (?,?) ON CONFLICT(name) DO UPDATE SET document=excluded.document",
);
function read(name, fallback) {
  const row = get.get(name);
  return row ? JSON.parse(row.document) : fallback;
}
function write(name, value) {
  put.run(name, JSON.stringify(value));
}
function plannerUsesDestination(id) {
  return Boolean(db.prepare(`
    SELECT 1 FROM collections AS c
    WHERE c.name GLOB 'planner-*' AND (
      EXISTS (SELECT 1 FROM json_each(c.document, '$.favorites') WHERE value = ?)
      OR EXISTS (
        SELECT 1 FROM json_each(c.document, '$.trips') AS trip,
          json_each(trip.value, '$.days') AS day
        WHERE json_extract(day.value, '$.destinationId') = ?
      )
    ) LIMIT 1
  `).get(id, id));
}
function transaction(callback) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = callback();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
transaction(() => {
  if (read("migration-json-v1", false)) return;
  for (const file of fs.readdirSync(directory)) {
    if (!/^(users|sessions|bookings|messages|planner-[\w-]+)\.json$/.test(file))
      continue;
    write(
      path.basename(file, ".json"),
      JSON.parse(fs.readFileSync(path.join(directory, file), "utf8")),
    );
  }
  write("migration-json-v1", true);
});
function healthy() {
  try { return !!db.prepare("SELECT 1 FROM collections WHERE name=?").get("migration-json-v1"); }
  catch { return false; }
}
module.exports = { read, write, transaction, healthy, plannerUsesDestination, close: () => db.close() };
