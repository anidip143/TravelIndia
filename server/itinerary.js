const { visible } = require("./portal");
async function offline(input) {
  const {
    destination,
    days,
    travelType = "Solo",
    interests = [],
    origin = "",
    transport = "Local transport",
    accommodation = "Guesthouse",
    travellers = 1,
    travelDate = "",
  } = input;
  const d = (await visible("destinations")).find(
    (x) => x.name.toLowerCase() === destination.toLowerCase(),
  );
  const activities = d?.thingsToDo || [
    "Old town walk",
    "Regional market",
    "Local museum",
  ];
  const estimate = Math.round(((d?.price || 7500) / (d?.duration || 3)) * days * travellers);
  const stay = Math.round(estimate * 0.45),
    food = Math.round(estimate * 0.22),
    travel = Math.round(estimate * 0.18);
  const kitchens = {
    Jaipur: "LMB in the old city",
    Mumbai: "Britannia & Co.",
    Delhi: "Karim’s near Jama Masjid",
    Kolkata: "Peter Cat",
    Kerala: "Paragon",
    Goa: "A Goan fish-thali kitchen",
  };
  const allowance = Math.floor(estimate / days);
  return {
    destination,
    travelType,
    departure: travelDate,
    latitude: d?.coordinates[0],
    longitude: d?.coordinates[1],
    budget: "INR " + estimate.toLocaleString("en-IN"),
    budgetPaise: Math.round(Number(input.budget ?? estimate) * 100),
    days: Array.from({ length: Number(days) }, (_, i) => ({
      day: "Day " + (i + 1),
      activities: [
        "Morning · " + activities[(2 * i) % activities.length],
        "Afternoon · " + activities[(2 * i + 1) % activities.length],
        "Evening · " +
          (interests.length
            ? interests[i % interests.length] + " time in " + destination
            : "Explore a neighbourhood market"),
        "Estimated daily allowance · INR " +
          (allowance + (i === days - 1 ? estimate % days : 0)).toLocaleString(
            "en-IN",
          ),
      ],
    })),
    hotel: {
      name: accommodation + " in " + destination,
      address: d?.stay || destination,
    },
    restaurants: [
      {
        name: kitchens[destination] || "Regional kitchen or local food market",
        address: d?.food || destination,
      },
    ],
    tips: [
      d?.travelTips || "Confirm opening hours locally.",
      transport +
        " for local journeys" +
        (origin ? ". Plan arrival from " + origin + "." : "."),
      "Packing checklist · refillable water bottle, comfortable shoes, ID, charger and seasonal layers.",
      "Estimated group cost for " +
        travellers +
        " traveler(s) · INR " +
        estimate.toLocaleString("en-IN"),
      "INR breakdown · stay " +
        stay +
        ", food " +
        food +
        ", transport " +
        travel +
        ", activities " +
        (estimate - stay - food - travel) +
        ".",
    ],
  };
}
async function providerItinerary(raw, input) {
  const starter = await offline(input);
  const text = (value, max) => typeof value === "string" && !!value.trim() && value.length <= max;
  const venue = item => text(item?.name, 160) && text(item.address, 300);
  if (!Array.isArray(raw?.days) || raw.days.length !== input.days ||
      raw.days.some(d => !Array.isArray(d?.activities) || d.activities.length < 3 ||
        d.activities.length > 30 || !d.activities.every(a => text(a, 160))) ||
      !venue(raw.hotel) || !Array.isArray(raw.restaurants) || !raw.restaurants.length ||
      raw.restaurants.length > 10 || !raw.restaurants.every(venue) ||
      !Array.isArray(raw.tips) || !raw.tips.length || raw.tips.length > 20 || !raw.tips.every(t => text(t, 1000)) ||
      !Number.isSafeInteger(raw.estimatedCostINR) || raw.estimatedCostINR < 0 || raw.estimatedCostINR > 100000000) {
    throw new Error("Incomplete provider itinerary");
  }
  return {
    ...starter,
    days: raw.days.map((d, i) => ({ day: "Day " + (i + 1), activities: d.activities.map(a => a.trim()) })),
    hotel: { name: raw.hotel.name, address: raw.hotel.address },
    restaurants: raw.restaurants.map(({ name, address }) => ({ name, address })),
    tips: raw.tips,
    budget: "INR " + raw.estimatedCostINR.toLocaleString("en-IN"),
    budgetPaise: Math.round(Number(input.budget ?? raw.estimatedCostINR) * 100),
  };
}
module.exports = { offline, providerItinerary };
