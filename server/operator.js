require("dotenv").config({ quiet: true });
const { read, write, transaction } = require("./storage");
const { issueReset } = require("./portal");
const { clientOrigin } = require("./config");
const [action, email] = process.argv.slice(2);

function account(users) {
  const user = users.find(u => u.email === email?.trim().toLowerCase());
  if (!user || user.disabled) throw new Error("Use an existing active account email.");
  return user;
}
async function run() {
  if (action === "promote") {
    await transaction(async () => {
      const users = await read("users", []);
      const user = account(users);
      if (user.role === "admin") return;
      user.role = "admin";
      await write("users", users);
      for (const [collection, field] of [["sessions", "userId"], ["resets", "id"]]) {
        const entries = Object.entries(await read(collection, {}));
        await write(collection, Object.fromEntries(entries.filter(([, entry]) => entry[field] !== user.id)));
      }
    });
    console.log("Administrator access granted. Sign in again.");
  } else if (action === "reset") {
    const origin = clientOrigin(process.env.CLIENT_URL, process.env.NODE_ENV === "production");
    const user = account(await read("users", []));
    if (!user.passwordHash) throw Error("Use Google account recovery for this account.");
    console.log(origin + "/reset-password#" + await issueReset(user.id));
  } else {
    throw new Error("Use promote or reset followed by an existing account email.");
  }

}
run().catch(()=>{console.error("Operator failed. Check the account and database configuration.");process.exitCode=1}).finally(require("./storage").close);
