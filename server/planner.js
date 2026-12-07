const express = require("express");
const { randomUUID } = require("node:crypto");
const { mutation, read, write } = require("./storage");

const categories = ["Stay", "Food", "Transport", "Activities", "Other"];
const validPlace = async id => (await read("destinations", [])).some(place => place.id === id);
const shortText = (v, max) => typeof v === "string" && !!v.trim() && v.length <= max;

async function validateTrip(body, previous) {
  if (!shortText(body?.title, 100)) return "Enter a trip name of up to 100 characters.";
  if(body.notes!==undefined && (!Array.isArray(body.notes)||body.notes.length>60||body.notes.some(n=>!shortText(n,1000))))return "Use up to 60 notes of at most 1000 characters.";
  if (!Array.isArray(body.days) || body.days.length < 1 || body.days.length > 21) return "Choose between 1 and 21 days.";
  if (body.departure && (typeof body.departure !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(body.departure) || Number.isNaN(Date.parse(body.departure)) || new Date(body.departure).toISOString().slice(0, 10) !== body.departure)) return "Enter a valid departure date.";
  const places = new Map((await read("destinations", [])).map(p => [p.id, p]));
  for (const [index, day] of body.days.entries()) {
    const place = places.get(day?.destinationId);
    if (!place || (place.archived && previous?.days[index]?.destinationId !== place.id)) return "Choose a destination for each day.";
    if (!Array.isArray(day.activities) || day.activities.length > 30 || day.activities.some(a => !shortText(a, 160))) return "Use up to 30 activities per day, each between 1 and 160 characters.";
  }
  if (!Array.isArray(body.expenses) || body.expenses.length > 100) return "Use up to 100 expenses per trip.";
  for (const item of body.expenses) {
    if (!shortText(item?.label, 100) || !categories.includes(item.category) || !Number.isSafeInteger(item.paise) || item.paise < 1 || item.paise > 10000000000) return "Give each expense a description, category and positive INR amount up to 10 crore.";
  }
  if (!Number.isSafeInteger(body.budgetPaise) || body.budgetPaise < 0 || body.budgetPaise > 10000000000) return "Enter a valid budget between zero and 10 crore INR.";
}
function budget(expenses) {
  const byCategory = {};
  let total = 0;
  for (const { category, paise } of expenses) {
    byCategory[category] = (byCategory[category] || 0) + paise;
    total += paise;
  }
  return { total, byCategory };
}
function planner(currentUser) {
  const router = express.Router();
  router.use(async (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (["POST","PUT","DELETE"].includes(req.method)) return next();
    const user = await currentUser(req);
    if (!user) return res.status(401).json({ message: "Sign in to open your travel plans." });
    req.file = "planner-" + user.id;
    req.plans = await read(req.file, { trips: [], favorites: [] });
    next();
  });
  function edit(handler) {
    return mutation(async (req,res) => {
      const user = await currentUser(req);
      if (!user) return res.status(401).json({message:"Sign in to open your travel plans."});
      req.file = "planner-" + user.id;
      req.plans = await read(req.file, {trips:[],favorites:[]});
      if (req.params.tripId) {
        req.trip=req.plans.trips.find(t=>t.id===req.params.tripId);
        if(!req.trip)return res.status(404).json({message:"Trip not found in your account."});
      }
      return handler(req,res);
    });
  }
  router.get("/", (req, res) => res.json({ trips: req.plans.trips.map(({ id, title }) => ({ id, title })), favorites: req.plans.favorites }));
  router.put("/favorites/:id", edit(async (req, res) => {
    const id = Number(req.params.id);
    if ((req.body?.saved ? !(await read("destinations",[])).some(d=>d.id===id&&!d.archived) : !await validPlace(id)) || typeof req.body?.saved !== "boolean") return res.status(422).json({ message: "Choose a valid destination and save state." });
    const ids = new Set(req.plans.favorites);
    if (req.body.saved) ids.add(id); else ids.delete(id);
    req.plans.favorites = [...ids];
    await write(req.file, req.plans);
    res.json({ favorites: req.plans.favorites });
  }));
  router.param("tripId", (req, res, next, id) => {
    if (!req.plans) return next();
    req.trip = req.plans.trips.find(trip => trip.id === id);
    if (!req.trip) return res.status(404).json({ message: "Trip not found in your account." });
    next();
  });
  router.get("/trips/:tripId", (req, res) => res.json({ trip: req.trip, budget: budget(req.trip.expenses) }));
  async function save(req, res) {
    const error = await validateTrip(req.body, req.trip);
    if (error) return res.status(422).json({ message: error });
    if (req.trip && req.body.version !== req.trip.version) return res.status(409).json({ message: "This trip changed elsewhere. Reload the saved trip before editing again." });
    const { title, days, expenses, budgetPaise } = req.body;
    const trip = req.trip || { id: randomUUID(), version: 0 };
    Object.assign(trip, { title: title.trim(), notes:req.body.notes || req.trip?.notes || [], departure: req.body.departure || "", budgetPaise, days: days.map(d => ({ destinationId: d.destinationId, activities: d.activities.map(a => a.trim()) })), expenses: expenses.map(e => ({ label: e.label.trim(), category: e.category, paise: e.paise })), version: trip.version + 1 });
    if (!req.trip) req.plans.trips.push(trip);
    await write(req.file, req.plans);
    res.status(req.trip ? 200 : 201).json({ trip, budget: budget(trip.expenses) });
  }
  router.delete("/trips/:tripId",edit(async (req,res)=>{
    if(req.body?.version!==req.trip.version)return res.status(409).json({message:"Reload the trip before deleting."});
    req.plans.trips=req.plans.trips.filter(t=>t.id!==req.trip.id);await write(req.file,req.plans);res.json({message:"Trip deleted."});
  }));
  router.get("/places", async (req, res) => {
    const saved = new Set([...req.plans.favorites, ...req.plans.trips.flatMap(t => t.days.map(d => d.destinationId))]);
    res.json({destinations: (await read("destinations", [])).filter(d => !d.archived || saved.has(d.id))});
  });
  router.post("/trips", edit(save));
  router.put("/trips/:tripId", edit(save));
  return router;
}
module.exports = { planner, budget, shortText };
