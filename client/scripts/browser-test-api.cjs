// Browser suite entry point. Production starts server/index.js directly.
const database = new URL(process.env.DATABASE_URL);
if (process.env.NODE_ENV !== "test" || !["127.0.0.1", "localhost", "[::1]"].includes(database.hostname) ||
    !/^\/ti_test_[a-f0-9]{32}$/.test(database.pathname)) {
  throw Error("Browser fixtures require an isolated local test database.");
}
const app = require("../../server/index");
app.locals.verifyGoogle = async (credential, audience) => {
  const match = /^browser-fixture\.([a-f0-9]{64})$/.exec(credential);
  if (!match || audience !== process.env.GOOGLE_CLIENT_ID) throw Error("Unknown browser fixture");
  const now = Math.floor(Date.now()/1000);
  return { iss:"https://accounts.google.com", aud:audience, iat:now, exp:now+300, nonce:match[1],
    sub:"browser-traveler", email:"browser@example.test", email_verified:true, name:"Browser traveler" };
};
app.start().catch(() => { process.exitCode = 1; });
