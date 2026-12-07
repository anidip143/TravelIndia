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
if (action === "promote") {
  transaction(() => {
    const users = read("users", []);
    const user = account(users);
    if (user.role === "admin") return;
    user.role = "admin";
    write("users", users);
    for (const [collection, field] of [["sessions", "userId"], ["resets", "id"]]) {
      const entries = Object.entries(read(collection, {}));
      write(collection, Object.fromEntries(entries.filter(([, entry]) => entry[field] !== user.id)));
    }
  });
  console.log("Administrator access granted. Sign in again.");
} else if (action === "reset") {
  const origin = clientOrigin(process.env.CLIENT_URL, process.env.NODE_ENV === "production");
  const user = account(read("users", []));
  console.log(origin + "/reset-password#" + issueReset(user.id));
} else {
  throw new Error("Use promote or reset followed by an existing account email.");
}
