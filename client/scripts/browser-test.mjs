import { chromium } from "playwright-core";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import net from "node:net";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";
const root = fileURLToPath(new URL("../../", import.meta.url)),
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "travelindia-browser-"));
const socket = net.createServer();
socket.listen(0, "127.0.0.1");
await once(socket, "listening");
const port = socket.address().port;
await new Promise((r) => socket.close(r));
const base = "http://127.0.0.1:" + port,
  serverDir = path.join(root, "server");
const {isolatedDatabase} = await import("../../server/test-database.js");
const googleClientId = loadEnv("production", path.join(root,"client"), "VITE_GOOGLE_CLIENT_ID").VITE_GOOGLE_CLIENT_ID;
assert.ok(googleClientId, "Set VITE_GOOGLE_CLIENT_ID for the browser test and its preceding Vite build.");
const cleanupDatabase = await isolatedDatabase();
const env = {
  ...process.env,
  PORT: String(port),
  CLIENT_URL: base,
  DATA_DIR: dir,
  GEMINI_API_KEY: "",
  GOOGLE_CLIENT_ID: googleClientId,
  SMTP_URL: "",
  NODE_ENV: "test",
};
const launch = () => spawn(process.execPath, [path.join(root, "client/scripts/browser-test-api.cjs")], {
  cwd: serverDir,
  env,
  stdio: "ignore",
  windowsHide: true,
});
let server = launch();
async function stopServer() {
  if (server.exitCode !== null || server.signalCode) return;
  const exited = once(server, "exit");
  server.kill();
  await exited;
}
async function ready() {
  for (let n = 0; n < 80; n++) {
    try {
      if ((await fetch(base + "/api/health")).ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  throw Error("TravelIndia failed to become ready.");
}
let browser, page;
try {
  await ready();
  const executable =
    process.env.CHROME_PATH ||
    (process.platform === "win32"
      ? "C:/Program Files/Google/Chrome/Application/chrome.exe"
      : undefined);
  browser = await chromium.launch({
    executablePath: executable,
    headless: true,
  });
  page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("console", message => {
    if (message.type() !== "error") return;
    const url = message.location().url;
    if (message.text().startsWith("Failed to load resource:") &&
        (!url.startsWith(base) || url === base + "/api/admin" || url === base + "/missing")) return;
    errors.push(message.text());
  });
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.stack);
  });
  await page.route("**/*", (r) =>
    r.request().url().startsWith("http") && !r.request().url().startsWith(base)
      ? r.abort()
      : r.continue(),
  );

  page.on("response", (r) => {
    if (
      r.url().startsWith(base + "/api/") &&
      r.status() >= 400 &&
      !(r.status() === 403 && r.url().endsWith("/api/admin"))
    )
      errors.push(r.status() + " " + r.url());
  });
  const go = (route) =>
      page.goto(base + route, { waitUntil: "domcontentloaded" }),
    button = (name) => page.getByRole("button", { name, exact: true });
  const dynamic = (text) =>
    page.getByText(text, { exact: true }).first().waitFor();
  const links = new Set();
  const googleEndpoint = base + "/api/auth/google";
  await page.route(googleEndpoint, route=>route.fulfill({json:{enabled:false}}));
  await go("/register");
  await page.getByRole("alert").filter({hasText:"Google sign-in isn't configured"}).waitFor();
  await page.locator("[name=name]").fill("Demo Traveler");
  await page.locator("[name=email]").fill("browser@example.test");
  await page.locator("[name=password]").fill("test-only-password");
  await page.locator("[name=confirmPassword]").fill("test-only-password");
  await button("Create account").click();
  await page.waitForURL("**/dashboard");
  await dynamic("Demo Traveler");
  // Exercise the GIS browser callback separately from the server's ID-token tests.
  await page.unroute(googleEndpoint);
  const googleScript = "https://accounts.google.com/gsi/client";
  await button("Sign out").click();
  await page.getByRole("link", {name:"Sign in",exact:true}).waitFor();
  let configRequests = 0, credentialPosts = 0;
  await page.route(googleEndpoint, async route => {
    if (route.request().method() === "GET") {
      if (++configRequests === 1)
        return route.fulfill({contentType:"text/html",body:"<p>Starting service</p>"});
      await new Promise(resolve => setTimeout(resolve, 9000));
      return route.continue();
    }
    credentialPosts++;
    assert.match(route.request().postDataJSON().credential, /^browser-fixture\.[0-9a-f]{64}$/);
    await new Promise(resolve => setTimeout(resolve, 9000));
    return route.continue();
  });
  await page.route(googleScript, route => route.fulfill({contentType:"application/javascript",body:
    `window.google={accounts:{id:{
      initialize(options){this.options=options},
      renderButton(target){const button=document.createElement("button");button.textContent="Continue with Google";
        button.onclick=()=>this.options.callback({credential:"browser-fixture."+this.options.nonce});target.append(button)}
    }}};`}));
  await go("/login?next=%2Fwishlist");
  await page.getByRole("status").filter({hasText:"Waiting for the sign-in service"}).waitFor();
  await button("Continue with Google").click({timeout:20000});
  await page.getByLabel("Current TravelIndia password").fill("test-only-password",{timeout:20000});
  await button("Link Google and sign in").click();
  await page.waitForURL("**/wishlist", {timeout:20000});
  await page.evaluate(()=>localStorage.removeItem("travelindia-auth-session"));
  await page.reload();
  assert.equal((await page.request.get(base+"/api/auth/me")).status(),200);
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem("travelindia-auth-session"))?.user?.email === "browser@example.test");
  const cachedProfile=await page.evaluate(()=>JSON.parse(localStorage.getItem("travelindia-auth-session")));
  assert.deepEqual(Object.keys(cachedProfile).sort(),["revision","user"]);
  assert.equal(configRequests, 2);
  assert.equal(credentialPosts, 1);
  await page.unroute(googleEndpoint);
  await go("/admin");
  await page
    .getByRole("alert")
    .filter({ hasText: "Administrator access required." })
    .waitFor();
  await go("/explore");
  await page.getByRole("navigation",{name:"Destination pages"}).getByRole("button",{name:"2",exact:true}).click();
  assert.ok(new URL(page.url()).searchParams.get("page") === "2");
  await page.getByLabel("Filter by state").selectOption("Rajasthan");
  await page.getByLabel("Sort destinations").selectOption("price");
  await page.getByLabel("Search destinations").fill("Jaipur");
  await page.locator(".modern-destination a").click();
  await button("Save destination").click();
  await button("Remove from saved").waitFor();
  await go("/packages");
  await page.getByLabel("Maximum INR").fill("0");
  await dynamic("No packages match these filters.");
  await page.getByLabel("Maximum INR").fill("");
  await page.getByLabel("Search packages").fill("palace");
  await page.getByRole("link", { name: "A palace weekend in Jaipur" }).click();
  await page
    .getByRole("link", { name: "Start a demo booking inquiry" })
    .click();
  await page.getByLabel("Arrival").fill("2099-03-15");
  await page.getByLabel("Lead traveler").fill("Lead Guest");
  await button("Review booking").click();
  await button("Back to details").click();
  assert.equal(await page.getByLabel("Lead traveler").inputValue(), "Lead Guest");
  await button("Review booking").click();
  await button("Confirm demo booking").click();
  await button("Print or save confirmation PDF").waitFor();
  const confirmation = new URL(page.url()).pathname;
  assert.ok((await page.pdf()).byteLength > 1000);
  await go("/dashboard");
  await page.getByLabel("Display name").fill("Demo Traveler Updated");
  await button("Update profile").click();
  await page.getByRole("heading", {name:"Demo Traveler Updated"}).waitFor();
  await page
    .locator("textarea[name=text]")
    .fill("Traveler-submitted demo review");
  await button("Submit review").click();
  await dynamic("Review submitted for moderation.");
  page.once("dialog", (d) => d.accept());
  await button("Cancel booking").click();
  await page.getByText(/2099-03-15 · cancelled/).waitFor();
  await go("/trip-planner?destination=Jaipur");
  await page.getByLabel("Trip name", { exact: true }).fill("Jaipur test");
  await button("Create trip").click();
  await dynamic("Jaipur test");
  const editor = page.url();
  await page
    .getByLabel("New activity", { exact: true })
    .first()
    .fill("Amber Fort");
  await button("Add activity").first().click();
  await dynamic("Changes saved.");
  await page.getByLabel("New activity", {exact:true}).nth(1).fill("City Palace");
  await button("Add activity").nth(1).click();
  await page.locator("input[name=text]").nth(1).waitFor();
  await page.locator("input[name=text]").first().fill("Amber Fort at sunrise");
  await button("Save edit").first().click();
  for (const [label, category, amount] of [["Entry", "Activities", "250.50"], ["Lunch", "Food", "120.25"]]) {
    await page.getByLabel("Expense description").fill(label);
    await page.getByLabel("Category", {exact:true}).selectOption(category);
    await page.getByLabel("Amount in INR").fill(amount);
    await button("Add expense").click();
    await page.getByText(new RegExp(label + " · " + category)).waitFor();
  }
  await page.reload();
  await page.getByText("₹370.75", {exact:true}).waitFor();
  await stopServer();
  server = launch();
  await ready();
  await go(new URL(editor).pathname);
  await page.getByText("₹370.75", {exact:true}).waitFor();
  await page.emulateMedia({media:"print"});
  await page.locator(".print-days").getByText("Amber Fort at sunrise").waitFor();
  await page.locator(".print-days").getByText("City Palace").waitFor();
  assert.ok((await page.pdf()).byteLength > 1000);
  await page.emulateMedia({media:"screen"});
  assert.equal(
    await page.locator("input[name=text]").first().inputValue(),
    "Amber Fort at sunrise",
  );
  await go("/trip-planner?destination=Jaipur");
  await page.locator("[name=origin]").fill("Delhi");
  await page.locator("[name=travelDate]").fill("2099-03-15");
  await button("Create my itinerary").click();
  await page.getByText(/Offline itinerary · estimates/).waitFor();
  const downloading = page.waitForEvent("download");
  await button("Download PDF").click();
  const download = await downloading;
  const exported = fs.readFileSync(await download.path()).toString("latin1");
  assert.ok(exported.startsWith("%PDF-"));
  assert.ok(exported.includes("2099-03-15") && exported.includes("INR "));
  await button("Save itinerary").click();
  await page.getByRole("heading", { name: "Jaipur itinerary" }).waitFor();
  await go("/");
  await page.getByRole("button", { name: "Plan a trip to Goa" }).click();
  await page.getByRole("dialog").waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await button("Ask Ani").click();
  await button("Beach escape").click();
  await page.locator(".ani-recommendations article").first().waitFor();
  await button("New chat").click();
  assert.equal(await page.locator(".ani-recommendations article").count(),0);
  await page.keyboard.press("Escape");
  await page.locator(".ani-assistant").waitFor({state:"hidden"});
  await button("Surprise me").click();
  const goaInquiry = button("Plan a trip to Goa");
  const travellers = page.getByRole("combobox", {name:"Travellers", exact:true});
  let inquiriesSubmitted = 0;
  page.on("request", request => {
    if (request.method() === "POST" && request.url() === base + "/api/bookings") inquiriesSubmitted++;
  });
  for (const [width, height, exitButton] of [[1440, 900, "Done"], [375, 667, "Close request"]]) {
    await page.setViewportSize({width, height});
    await goaInquiry.click();
    await travellers.selectOption("3");
    await button("Continue").click();
    await button("Premium luxury").click();
    await button("Back").click();
    assert.equal(await travellers.inputValue(), "3");
    await button("Continue").click();
    assert.equal(await button("Premium luxury").getAttribute("aria-pressed"), "true");
    await button("Continue").click();
    await button("Back").click();
    await button("Continue").click();
    await button("Record request").click();
    await page.getByRole("status").filter({hasText: /Request recorded · TI-/}).waitFor();
    await button("Done").scrollIntoViewIfNeeded();
    for (const name of ["Close request", "Done"]) {
      const visible = await button(name).evaluate(el => {
        const rect = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        return rect.top >= 0 && rect.bottom <= innerHeight && rect.left >= 0 && rect.right <= innerWidth &&
          style.color !== style.backgroundColor && style.backgroundColor !== "rgba(0, 0, 0, 0)" &&
          el.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2));
      });
      assert.ok(visible, name + " is visible and reachable at " + width);
    }
    await button(exitButton).click();
    await page.getByRole("dialog").waitFor({state:"hidden"});
    assert.ok(await goaInquiry.evaluate(el => el === document.activeElement));
  }
  assert.equal(inquiriesSubmitted, 2, "Exiting a recorded inquiry must not submit it again");
  await page.setViewportSize({width:1440, height:900});
  await page
    .locator(".home-extras input[name=email]")
    .fill("reader@example.test");
  await button("Subscribe").click();
  await dynamic("Subscription recorded.");
  await go("/hotels");
  await page.getByLabel("Search stays").fill("no matching fixture");
  assert.equal(await page.locator("article.stay-card").count(),0);
  await go("/restaurants");
  await page.getByLabel("Search restaurants").fill("no matching fixture");
  assert.equal(await page.locator("article.taste-card").count(),0);
  await go("/contact");
  await page.locator("input[name=name]").fill("Traveler");
  await page.locator("input[name=email]").fill("reader@example.test");
  await page.locator("select").selectOption("Planning a trip");
  await page.locator("textarea").fill("Demo inquiry");
  await button("Send message").click();
  await dynamic("Message received.");
  await button("Sign out").click();
  await page.getByRole("link", {name:"Sign in",exact:true}).waitFor();
  execFileSync(
    process.execPath,
    ["operator.js", "promote", "browser@example.test"],
    { cwd: serverDir, env, stdio: "ignore" },
  );
  await go("/login?next=%2Fadmin");
  await page.locator("[name=email]").fill("browser@example.test");
  await page.locator("[name=password]").fill("test-only-password");
  await button("Sign in").click();
  await page.waitForURL("**/admin");
  await button("Add record").waitFor();
  await button("Add record").click();
  const destinationForm = page.locator("form.admin-form");
  const guide = {
    name: "Test destination", state: "Rajasthan", category: "Heritage",
    description: "A temporary guide for the catalog workflow.", price: "3500",
    duration: "2", bestTime: "Winter", thingsToDo: "Market walk\nMuseum visit",
    coordinates: "26.91, 75.79", food: "Regional thali", stay: "City guesthouse",
    transport: "Local bus", travelTips: "Bring walking shoes.",
  };
  for (const [field, value] of Object.entries(guide)) {
    await destinationForm.locator('[name="' + field + '"]').fill(value);
  }
  await button("Save details").click();
  const record = page.locator("article.record").filter({
    has: page.getByRole("heading", { name: guide.name, exact: true }),
  });
  await record.getByRole("button", { name: "Edit " + guide.name }).click();
  await destinationForm.locator('[name="price"]').fill("4900");
  await button("Save details").click();
  await destinationForm.waitFor({ state: "hidden" });
  const catalog = await (await page.request.get(base + "/api/destinations")).json();
  assert.equal(catalog.destinations.find(d => d.name === guide.name).price, 4900);
  page.once("dialog", d => d.accept());
  await record.getByRole("button", { name: "Delete destination" }).click();
  await record.waitFor({ state: "detached" });
  await dynamic("Destination deleted.");
  await page.getByRole("button", { name: /^reviews \(/ }).click();
  await button("Add record").click();
  await page.getByLabel("Reviewer", { exact: true }).fill("Portfolio demo");
  await page
    .getByLabel("Review", { exact: true })
    .fill("A browser-tested example.");
  await page.getByLabel("Published").check();
  await button("Save review").click();
  await dynamic("Portfolio demo");
  for (const section of ["users", "bookings", "packages", "messages", "subscribers"]) {
    await page.getByRole("button", {name: new RegExp("^" + section + " \\(")}).click();
    await page.locator("article.record").first().waitFor();
    if (section === "messages") {
      await button("Resolve").first().click();
      await button("Reopen").first().waitFor();
    }
    if (section === "subscribers") {
      page.once("dialog", d => d.accept());
      await button("Unsubscribe").first().click();
      await button("Unsubscribe").first().waitFor({state:"detached"});
    }
  }
  const shots = path.join(root, "docs", "screenshots");
  if (process.env.CAPTURE_SCREENSHOTS === "1") {
    fs.mkdirSync(shots, { recursive: true });
    await page.screenshot({ path: path.join(shots, "administration.png") });
    await go("/");
    await page.locator(".cinematic-hero h1").waitFor();
    await page.screenshot({ path: path.join(shots, "home.png") });
  }
  const content = await (await page.request.get(base + "/api/content")).json();
  const publicDetails = [
    ...catalog.destinations.filter(d => d.name !== guide.name).map(d => "/destination/" + d.id),
    ...content.packages.map(p => "/packages/" + p.id),
    ...content.blogs.map(p => "/blog/" + p.id),
  ];
  const localLinks = () => page.locator("a[href]").evaluateAll(anchors => anchors
    .filter(a => a.origin === location.origin && ["http:", "https:"].includes(a.protocol))
    .map(a => a.pathname + a.search));
  for (const route of publicDetails) {
    const response = await go(route);
    assert.equal(response.status(),200,route);
    if (route.startsWith("/destination/")) {
      const dest = catalog.destinations.find(d => route === "/destination/" + d.id);
      await page.getByRole("heading", {name:dest.name, exact:true}).first().waitFor();
    } else await page.locator("main h2").first().waitFor();
    for (const url of await localLinks()) links.add(url);
  }
  for (const width of [1440, 768, 390, 375]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of [
      "/",
      "/explore",
      "/destination/4",
      "/packages",
      "/packages/1",
      "/dashboard",
      "/admin",
      "/wishlist",
      "/blog",
      "/blog/1",
      "/about",
      "/contact",
      "/hotels",
      "/restaurants",
      "/privacy",
      "/terms",
      "/credits",
      "/trip-planner", "/login", "/register", "/auth", "/forgot-password", "/reset-password", "/booking", confirmation,
      "/missing",
      new URL(editor).pathname,
    ]) {
      const response = await go(route);
      assert.equal(response.status(), route === "/missing" ? 404 : 200, route);
      await page.locator("main h1").first().waitFor();
      if (width === 1440) for (const url of await localLinks()) links.add(url);
      if (width === 375 && route === "/") {
        await button("Toggle navigation").click();
        await page.getByRole("link", {name:"Discover",exact:true}).first().focus();
        await page.keyboard.press("Escape");
        assert.equal(await button("Toggle navigation").getAttribute("aria-expanded"),"false");
      }
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        "overflow " + width + " " + route,
      );
    }
  }
  for (const url of links) {
    const response = await page.request.head(base + url);
    assert.ok(response.ok(), response.status() + " linked from site: " + url);
  }
  const missingAsset = await page.request.get(base + "/assets/missing-test-file.js");
  assert.equal(missingAsset.status(),404);
  await go("/forgot-password");
  const resetLink = execFileSync(process.execPath, ["operator.js", "reset", "browser@example.test"], {cwd:serverDir,env,encoding:"utf8"}).trim();
  await go(new URL(resetLink).pathname + new URL(resetLink).hash);
  await page.getByLabel("New password").fill("replacement-browser-password");
  await button("Reset password").click();
  await dynamic("Password updated. Sign in to continue.");
  await go("/login");
  await page.locator("[name=email]").fill("browser@example.test");
  await page.locator("[name=password]").fill("replacement-browser-password");
  await button("Sign in").click();
  await page.waitForURL("**/dashboard");
  assert.deepEqual(errors, []);
  console.log(publicDetails.length + " published detail pages and " + links.size + " distinct internal link targets checked.");
  console.log(
    "Browser checks passed: registration, role protection, wishlist, booking, cancellation, trip edits, AI draft, newsletter, contact, review publishing and 27 routes at four viewport widths, including a backend restart and itinerary PDF.",
  );
} catch (e) {
  console.error(
    page?.url(),
    (page
      ? await page
          .locator("body")
          .innerText()
          .catch(() => "")
      : ""
    ).slice(0, 1200),
  );
  throw e;
} finally {
  await browser?.close();
  await stopServer();
  await cleanupDatabase();
  fs.rmSync(dir, { recursive: true, force: true });
}
