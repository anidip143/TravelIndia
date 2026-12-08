const express = require("express");
const crypto = require("node:crypto");
const { mutation, read, write, transaction, plannerUsesDestination } = require("./storage");
const { shortText, budget } = require("./planner");
const rows = async (name) => await read(name, []);
const visible = async (name) => (await rows(name)).filter((row) => !row.archived);
const fail = (res, status, message) => res.status(status).json({ message });
const { validEmail: emailOK } = require("./config");
const { calendarDate: validDate, clientOrigin } = require("./config");
const today = () => new Date().toISOString().slice(0, 10);
const hash = (value) => crypto.createHash("sha256").update(value).digest("hex");
const cleanUser = ({ id, name, email, role, disabled, createdAt }) => ({
  id,
  name,
  email,
  role: role || "traveler",
  disabled: !!disabled,
  createdAt,
});
const lists = [
  "destinations",
  "packages",
  "users",
  "bookings",
  "messages",
  "reviews",
  "subscribers",
];
function portal({ currentUser, hashPassword }) {
  const api = express.Router();
  async function signed(req, res, next) {
    req.user = await currentUser(req);
    return req.user ? next() : fail(res, 401, "Sign in to continue.");
  }
  function accountMutation(handler, adminOnly = false) {
    return mutation(async (req, res) => {
      req.user = await currentUser(req);
      if (!req.user) return fail(res, 401, "Sign in to continue.");
      if (adminOnly && req.user.role !== "admin") return fail(res, 403, "Administrator access required.");
      return handler(req, res);
    });
  }
  const adminMutation = handler => accountMutation(handler, true);
  api.get("/content", async (_req, res) => {
    const counts = new Map();
    for (const b of await rows("bookings"))
      if (b.packageId && b.status === "demo confirmed")
        counts.set(b.packageId, (counts.get(b.packageId) || 0) + 1);
    res.json({
      packages: (await visible("packages")).sort(
        (a, b) => (counts.get(b.id) || 0) - (counts.get(a.id) || 0),
      ),
      blogs: await visible("blogs"),
      reviews: (await visible("reviews"))
        .filter((r) => r.published)
        .map(({ id, name, city, text, sample }) => ({
          id,
          name,
          city,
          text,
          sample,
        })),
    });
  });
  api.post("/newsletter", mutation(async (req, res) => {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    if (!emailOK(email)) return fail(res, 422, "Enter a valid email address.");
    const entries = await rows("subscribers");
    if (!entries.some((r) => r.email === email))
      await write("subscribers", [
        ...entries,
        { id: crypto.randomUUID(), email, createdAt: new Date().toISOString() },
      ]);
    res.json({ message: "Your subscription request has been recorded." });
  }));
  api.post("/auth/forgot", async (req, res) => {
    const email = (typeof req.body?.email === "string" ? req.body.email : "")
      .trim()
      .toLowerCase();
    if (!emailOK(email)) return fail(res, 422, "Enter a valid email.");
    if (!process.env.SMTP_URL || !process.env.MAIL_FROM)
      return fail(
        res,
        503,
        "Email recovery is offline. Ask the site operator for a one-time reset link.",
      );
    const user = (await rows("users")).find((u) => u.email === email && !u.disabled && u.passwordHash);
    if (user) {
      const token = await issueReset(user.id);
      const url = new URL(
        "/reset-password",
        clientOrigin(process.env.CLIENT_URL, process.env.NODE_ENV === "production"),
      );
      url.hash = token;
      try {
        await require("nodemailer")
          .createTransport(process.env.SMTP_URL)
          .sendMail({
            to: user.email,
            from: process.env.MAIL_FROM,
            subject: "Reset your TravelIndia password",
            text: "Use this link within 15 minutes: " + url.href,
          });
      } catch {
        console.warn("Password recovery email delivery failed.");
      }
    }
    res.json({
      message:
        "If your account is eligible, check your inbox for a reset link.",
    });
  });
  api.post("/auth/reset", mutation(async (req, res) => {
    const { token, password } = req.body || {};
    if (
      !shortText(token, 128) ||
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 256
    )
      return fail(
        res,
        422,
        "Enter a valid link and an 8–256 character password.",
      );
    return await transaction(async () => {
      const resets = await read("resets", {}), key = hash(token), entry = resets[key];
      if (!entry || entry.until <= Date.now()) return fail(res, 422, "This link is invalid or expired.");
      await write(
        "users",
        (await rows("users")).map((u) =>
          u.id === entry.id
            ? { ...u, passwordHash: hashPassword(password) }
            : u,
        ),
      );
      await write(
        "sessions",
        Object.fromEntries(
          Object.entries(await read("sessions", {})).filter(
            ([, s]) => s.userId !== entry.id,
          ),
        ),
      );
      delete resets[key];
      await write("resets", resets);
      return res.json({ message: "Password updated. Sign in with your new password." });
    });
  }));
  api.post("/reviews", accountMutation(async (req, res) => {
    if (!shortText(req.body?.text, 800))
      return fail(res, 422, "Enter a review of up to 800 characters.");
    const entries = await rows("reviews");
    if (
      entries.some(
        (r) => r.authorId === req.user.id && !r.archived && !r.published,
      )
    )
      return fail(res, 409, "Your previous review is awaiting moderation.");
    entries.push({
      id: Math.max(0, ...entries.map((r) => r.id)) + 1,
      name: req.user.name,
      authorId: req.user.id,
      text: req.body.text.trim(),
      city: "",
      sample: false,
      published: false,
    });
    await write("reviews", entries);
    res.status(201).json({ message: "Review submitted for moderation." });
  }));
  api.get("/account", signed, async (req, res) => {
    const plans = await read("planner-" + req.user.id, { trips: [], favorites: [] });
    res.json({
      user: cleanUser(req.user),
      favorites: plans.favorites,
      trips: plans.trips.map((t) => ({
        id: t.id,
        title: t.title,
        spent: budget(t.expenses).total,
        budget: t.budgetPaise,
      })),
      bookings: (await rows("bookings"))
        .filter((b) => b.userId === req.user.id)
        .reverse(),
    });
  });
  api.patch("/account", accountMutation(async (req, res) => {
    if (!shortText(req.body?.name, 80) || req.body.name.trim().length < 2)
      return fail(res, 422, "Enter a name between 2 and 80 characters.");
    const user = (await rows("users")).find(u => u.id === req.user.id);
    user.name = req.body.name.trim();
    await write(
      "users",
      (await rows("users")).map((u) => (u.id === user.id ? user : u)),
    );
    res.json({ user: cleanUser(user) });
  }));
  api.post("/reservations", accountMutation(async (req, res) => {
    const {
      packageId,
      destinationId,
      start,
      end,
      travellers,
      lead,
      email,
      requestId,
    } = req.body || {};
    if (!shortText(requestId, 80))
      return fail(res, 422, "Refresh the booking form and retry.");
    const entries = await rows("bookings"),
      previous = entries.find(
        (b) => b.userId === req.user.id && b.requestId === requestId,
      );
    if (previous) {
      const same = (packageId ?? null) === previous.packageId && (packageId ? destinationId == null || destinationId === previous.destinationId : destinationId === previous.destinationId) &&
        start === previous.start && end === previous.end && travellers === previous.travellers && typeof lead === "string" && lead.trim() === previous.lead && typeof email === "string" && email.trim() === previous.email;
      return same ? res.json({ booking: previous }) : fail(res, 409, "This booking reference was already used for different details. Start a new booking.");
    }
    const pkg =
      packageId && (await visible("packages")).find((p) => p.id === packageId);
    const place = (await visible("destinations")).find(
      (d) => d.id === (pkg ? pkg.destinationId : destinationId),
    );
    if (!place || (packageId != null && !pkg) || (pkg && destinationId != null && destinationId !== pkg.destinationId))
      return fail(res, 422, "Choose a current destination or package.");
    if (
      !validDate(start) ||
      !validDate(end) ||
      start < today() ||
      end < start ||
      !Number.isInteger(travellers) ||
      travellers < 1 ||
      travellers > 12 ||
      !shortText(lead, 80) ||
      !emailOK(email)
    )
      return fail(
        res,
        422,
        "Check your dates, traveler count, lead traveler and email.",
      );
    const duration = 1 + (Date.parse(end) - Date.parse(start)) / 86400000;
    if (duration > 60 || (pkg && duration !== pkg.duration))
      return fail(
        res,
        422,
        "Check the duration against your selected journey.",
      );
    const unit = pkg
      ? pkg.price
      : Math.round((place.price / place.duration) * duration);
    const booking = {
      reference: "TI-" + crypto.randomUUID(),
      requestId,
      userId: req.user.id,
      destinationId: place.id,
      packageId: pkg?.id || null,
      destination: place.name,
      title: pkg?.name || place.name,
      start,
      end,
      travellers,
      lead: lead.trim(),
      email: email.trim(),
      total: unit * travellers,
      currency: "INR",
      status: "demo confirmed",
      createdAt: new Date().toISOString(),
    };
    await write("bookings", [...entries, booking]);
    res.status(201).json({ booking });
  }));
  api.patch("/reservations/:ref", accountMutation(async (req, res) => {
    const entries = await rows("bookings"),
      b = entries.find(
        (b) => b.reference === req.params.ref && b.userId === req.user.id,
      );
    if (!b) return fail(res, 404, "Booking not found.");
    if (b.status !== "demo confirmed" || b.start <= today())
      return fail(res, 409, "Only future demo bookings can be cancelled.");
    b.status = "cancelled";
    await write("bookings", entries);
    res.json({ booking: b });
  }));
  api.use("/admin", signed, (req, res, next) =>
    req.user.role === "admin"
      ? next()
      : fail(res, 403, "Administrator access required."),
  );
  api.get("/admin", async (_req, res) => {
    const data = Object.fromEntries(
      await Promise.all(lists.map(async (k) => [k, k === "users" ? (await rows(k)).map(cleanUser) : await rows(k)])),
    );
    res.json({
      data,
      stats: Object.fromEntries(
        lists.map((k) => [k, data[k].filter((r) => !r.archived).length]),
      ),
    });
  });
  api.post("/admin/:section", adminMutation(async (req, res) => {
    const section = req.params.section;
    if (!["destinations", "packages", "reviews"].includes(section))
      return fail(res, 404, "Unknown collection.");
    const entries = await rows(section);
    const lastRemoved = section === "destinations" ? await read("last-deleted-destination", 0) : 0;
    const id = entries.reduce((max, row) => Math.max(max, row.id), lastRemoved) + 1;
    const item = await contentItem(section, req.body, id);
    if (!item)
      return fail(
        res,
        422,
        "Check all fields, prices, duration, coordinates and destination selection.",
      );
    await write(section, [...entries, item]);
    res.status(201).json({ id });
  }));
  api.delete("/admin/destinations/:id", adminMutation(async (req, res) => {
    const id = Number(req.params.id);
    const result = await transaction(async () => {
      const destinations = await rows("destinations");
      if (!destinations.some(d => d.id === id)) return [404, "Destination not found."];
      let referenced = await plannerUsesDestination(id);
      for (const collection of ["packages", "bookings", "blogs"]) {
        if (referenced) break;
        referenced = (await rows(collection)).some(record => record.destinationId === id);
      }
      if (referenced) return [409, "This destination is linked to saved travel data or published content. Use Archive to remove it from discovery."];
      await write("last-deleted-destination", Math.max(await read("last-deleted-destination", 0), id));
      await write("destinations", destinations.filter(d => d.id !== id));
      return [200, "Destination deleted."];
    });
    res.status(result[0]).json({ message: result[1] });
  }));
  api.patch("/admin/:section/:id", adminMutation(async (req, res) => {
    if (!req.body || Array.isArray(req.body) || typeof req.body !== "object" || !Object.keys(req.body).length) return fail(res, 422, "Provide the fields to update.");
    const { section, id } = req.params;
    if (!lists.includes(section)) return fail(res, 404, "Unknown collection.");
    const entries = await rows(section),
      item = entries.find(
        (r) => String(r.id ?? r.reference ?? r.createdAt) === id,
      );
    if (!item) return fail(res, 404, "Record not found.");
    if (["destinations", "packages", "reviews"].includes(section)) {
      const update = await contentItem(section, { ...item, ...req.body }, item.id);
      if (!update) return fail(res, 422, "Invalid content fields.");
      if (
        section === "destinations" &&
        update.archived &&
        (await visible("packages")).some((p) => p.destinationId === item.id)
      )
        return fail(res, 409, "Archive linked packages first.");
      Object.assign(item, update);
    } else if (section === "users") {
      if (item.role === "admin" || typeof req.body.disabled !== "boolean")
        return fail(res, 422, "Only traveler accounts can be suspended.");
      item.disabled = req.body.disabled;
      if (item.disabled)
        await write(
          "sessions",
          Object.fromEntries(
            Object.entries(await read("sessions", {})).filter(
              ([, s]) => s.userId !== item.id,
            ),
          ),
        );
    } else if (section === "bookings") {
      if (req.body.status !== "cancelled")
        return fail(res, 422, "Choose cancellation.");
      item.status = "cancelled";
    } else if (section === "messages") {
      if (typeof req.body.resolved !== "boolean") return fail(res, 422, "Choose whether the message is resolved.");
      item.resolved = req.body.resolved;
    } else if (section === "subscribers") {
      if (req.body.remove !== true) return fail(res, 422, "Confirm subscriber removal.");
      await write(
        section,
        entries.filter((x) => x !== item),
      );
      return res.json({ message: "Subscriber removed." });
    }
    await write(section, entries);
    res.json({ message: "Changes saved." });
  }));
  return api;
}
async function contentItem(section, b, id) {
  if (!b || typeof b !== "object") return null;
  if (["archived", "published", "sample", "featured"].some(k => k in b && typeof b[k] !== "boolean")) return null;
  const archived = b.archived === true;
  if (section === "reviews")
    return shortText(b.name, 80) && shortText(b.text, 800) && (!b.city || shortText(b.city, 80))
      ? {
          id,
          name: b.name,
          text: b.text,
          city: String(b.city || "").slice(0, 80),
          published: b.published === true,
          sample: b.sample !== false,
          archived,
        }
      : null;
  if (
    !shortText(b.name, 100) ||
    !shortText(b.description, 2400) ||
    !shortText(b.category, 60) ||
    !Number.isSafeInteger(b.price) ||
    b.price < 1 ||
    b.price > 10000000 ||
    !Number.isInteger(b.duration) ||
    b.duration < 1 ||
    b.duration > 30
  )
    return null;
  const base = {
    id,
    name: b.name.trim(),
    description: b.description.trim(),
    category: b.category.trim(),
    price: b.price,
    duration: b.duration,
    archived,
  };
  const lines = (a) =>
    Array.isArray(a) &&
    a.length > 0 &&
    a.length <= 40 &&
    a.every((x) => shortText(x, 300));
  if (section === "packages")
    return (await visible("destinations")).some((d) => d.id === b.destinationId) &&
      lines(b.included) &&
      lines(b.excluded) &&
      lines(b.itinerary) &&
      b.itinerary.length === b.duration
      ? {
          ...base,
          destinationId: b.destinationId,
          included: b.included,
          excluded: b.excluded,
          itinerary: b.itinerary,
        }
      : null;
  if (
    !["state", "bestTime", "food", "stay", "transport", "travelTips"].every(
      (k) => shortText(b[k], 500),
    ) ||
    !lines(b.thingsToDo)
  )
    return null;
  if (
    !Array.isArray(b.coordinates) ||
    b.coordinates.length !== 2 ||
    !b.coordinates.every(
      (n, i) => Number.isFinite(n) && Math.abs(n) <= (i ? 180 : 90),
    )
  )
    return null;
  if (b.rating != null && (!Number.isFinite(Number(b.rating)) || Number(b.rating) < 0 || Number(b.rating) > 5)) return null;
  if (
    b.image != null && b.image !== "" &&
    !(
      typeof b.image === "string" &&
      (/^https:\/\//.test(b.image) || /^\/places\/[\w.-]+$/.test(b.image))
    )
  )
    return null;
  if (b.image?.startsWith("https:")) {
    try { const url = new URL(b.image); if (url.username || url.password) return null; }
    catch { return null; }
  }
  return {
    ...base,
    state: b.state,
    location: b.state,
    bestTime: b.bestTime,
    food: b.food,
    stay: b.stay,
    transport: b.transport,
    travelTips: b.travelTips,
    thingsToDo: b.thingsToDo,
    coordinates: b.coordinates,
    featured: b.featured === true,
    rating: b.rating == null ? 4.5 : Number(b.rating),
    image: b.image || "",
  };
}
async function issueReset(id) {
  const token = crypto.randomBytes(32).toString("hex");
  await transaction(async () => {
    const active = Object.fromEntries(Object.entries(await read("resets", {})).filter(
      ([, x]) => x.id !== id && x.until > Date.now(),
    ));
    active[hash(token)] = { id, until: Date.now() + 900000 };
    await write("resets", active);
  });
  return token;
}
module.exports = { portal, issueReset, visible };
