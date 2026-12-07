const {Client} = require("pg");
const {randomUUID} = require("node:crypto");
async function isolatedDatabase() {
  if (!process.env.TEST_DATABASE_URL) throw Error("Set TEST_DATABASE_URL to a dedicated local travelindia_test database.");
  const url = new URL(process.env.TEST_DATABASE_URL);
  if (!["localhost","127.0.0.1","[::1]"].includes(url.hostname) || url.pathname !== "/travelindia_test")
    throw Error("TEST_DATABASE_URL must point to a local travelindia_test database.");
  const name = "ti_test_" + randomUUID().replaceAll("-","");
  const admin = new Client({connectionString:url.href});
  await admin.connect();
  await admin.query("CREATE DATABASE " + name + " TEMPLATE template0 ENCODING 'UTF8' LC_COLLATE 'C' LC_CTYPE 'C'");
  url.pathname = "/" + name;
  process.env.DATABASE_URL = url.href;
  return async () => {
    try { await admin.query("DROP DATABASE " + name + " WITH (FORCE)"); }
    finally {await admin.end();}
  };
}
module.exports = {isolatedDatabase};
