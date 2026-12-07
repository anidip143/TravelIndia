require("dotenv").config({quiet:true});
const {DatabaseSync} = require("node:sqlite");
const {isDeepStrictEqual} = require("node:util");
const path = require("node:path");
const store = require("./storage");
async function migrate(file) {
  const source = new DatabaseSync(file,{readOnly:true});
  try {
    source.exec("BEGIN");
    if(source.prepare("PRAGMA integrity_check").get().integrity_check !== "ok") throw Error("SQLite integrity check failed.");
    const records = source.prepare("SELECT name,document FROM collections ORDER BY name").all();
    if(!records.length) throw Error("Source is empty.");
    await store.initialize();
    await store.transaction(async () => {
      const names = new Set(records.map(row => row.name));
      if ((await store.collectionNames()).some(name => !names.has(name))) throw Error("Target contains unrelated collections.");
      for(const {name,document} of records) {
        const value = JSON.parse(document);
        const existing = await store.read(name,undefined);
        if(existing !== undefined && !isDeepStrictEqual(existing,value)) throw Error("Target contains conflicting data. Use an empty Neon branch.");
        if(existing === undefined) await store.write(name,value);
        if(!isDeepStrictEqual(await store.read(name),value)) throw Error("Verification failed.");
      }
    });
    return records.length;
  } finally { source.close(); }
}
module.exports = {migrate};
if(require.main === module) migrate(process.argv[2] || path.join(process.env.DATA_DIR || path.join(__dirname,"data"),"travelindia.sqlite"))
  .then(n=>console.log("Verified collections:",n)).catch(()=>{console.error("Migration failed. Check the source, database access and that the target is empty or identical.");process.exitCode=1}).finally(store.close);
