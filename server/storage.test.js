const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), os=require("node:os"), path=require("node:path");
const {DatabaseSync} = require("node:sqlite");
const store=require("./storage");
const {isolatedDatabase}=require("./test-database");
test("verified SQLite import, retry, conflict rollback and concurrent updates",async()=>{
  const cleanup=await isolatedDatabase();
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"ti-import-"));
  try {
    const file=path.join(dir,"source.sqlite");
    const db=new DatabaseSync(file);
    db.exec("CREATE TABLE collections(name text primary key,document text)");
    db.prepare("INSERT INTO collections VALUES(?,?)").run("users",JSON.stringify([{id:"traveler"}]));
    db.close();
    const {migrate}=require("./migrate-sqlite");
    assert.equal(await migrate(file),1);
    assert.equal(await migrate(file),1);
    await store.write("users",[]);
    const newer = new DatabaseSync(file);
    newer.prepare("INSERT INTO collections VALUES(?,?)").run("bookings","[]");
    newer.close();
    await assert.rejects(migrate(file));
    assert.deepEqual(await store.read("users"),[]);
    assert.equal(await store.read("bookings",undefined),undefined);
    await Promise.all(Array.from({length:5},()=>store.transaction(async()=>store.write("count",(await store.read("count",0))+1))));
    assert.equal(await store.read("count"),5);
    assert.equal(await store.healthy(),true);
  } finally {await store.close();await cleanup();fs.rmSync(dir,{recursive:true,force:true});}
});
