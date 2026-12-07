const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { DatabaseSync, backup } = require("node:sqlite");

test("legacy import, live SQLite backup and restored data survive reopening", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "travelindia-storage-"));
  process.env.DATA_DIR = dir;
  const legacy = [{ id: "fixture", name: "Legacy traveler" }];
  const file = path.join(dir, "users.json");
  fs.writeFileSync(file, JSON.stringify(legacy));
  const store = require("./storage");
  try {
    assert.deepEqual(store.read("users", []), legacy);
    assert.equal(store.healthy(), true);
    store.write("planner-fixture", { favorites: [4], trips: [] });
    const source = new DatabaseSync(path.join(dir, "travelindia.sqlite"), {readOnly:true});
    const copy = path.join(dir, "backup.sqlite");
    try { await backup(source, copy); } finally { source.close(); }
    const restored = new DatabaseSync(copy, {readOnly:true});
    try {
      assert.equal(restored.prepare("PRAGMA integrity_check").get().integrity_check, "ok");
      const record = restored.prepare("SELECT document FROM collections WHERE name=?");
      assert.deepEqual(JSON.parse(record.get("users").document), legacy);
      assert.deepEqual(JSON.parse(record.get("planner-fixture").document).favorites, [4]);
      assert.deepEqual(JSON.parse(fs.readFileSync(file, "utf8")), legacy);
    } finally { restored.close(); }
  } finally {
    store.close();
    assert.equal(store.healthy(), false);
    fs.rmSync(dir, {recursive:true, force:true});
  }
});
