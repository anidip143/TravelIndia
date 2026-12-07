const { read, write, transaction } = require("./storage");
const original = require("../client/src/data/catalog.json");
const extensions = [
  [
    "Ladakh",
    "Ladakh",
    "Adventure",
    34.16,
    77.58,
    "June – September",
    "Leh Palace|Shanti Stupa|Hemis Monastery",
    "Thukpa and Ladakhi barley bread",
    "Allow time to acclimatise in Leh before travelling higher.",
  ],
  [
    "Shimla",
    "Himachal Pradesh",
    "Hill Station",
    31.1,
    77.17,
    "March – June",
    "The Ridge|Viceregal Lodge|Jakhu Hill",
    "Siddu and Himachali dham",
    "Use the pedestrian Mall for an evening walk.",
  ],
  [
    "Rajasthan",
    "Rajasthan",
    "Historical",
    26.3,
    73.02,
    "October – March",
    "Mehrangarh Fort|Jaswant Thada|Jodhpur old city",
    "Dal baati churma and block printing",
    "Base this western Rajasthan route in Jodhpur.",
  ],
  [
    "Sikkim",
    "Sikkim",
    "Hill Station",
    27.33,
    88.61,
    "March – May",
    "Rumtek Monastery|Gangtok ridge|Enchey Monastery",
    "Momos and traditional weaving",
    "Check local permit requirements before mountain excursions.",
  ],
  [
    "Meghalaya",
    "Meghalaya",
    "Nature",
    25.58,
    91.89,
    "October – April",
    "Ward’s Lake|Nohkalikai Falls|Sohra plateau",
    "Khasi rice dishes and woven baskets",
    "Carry rain protection and confirm trail conditions locally.",
  ],
  [
    "Agra",
    "Uttar Pradesh",
    "Historical",
    27.18,
    78.02,
    "October – March",
    "Taj Mahal|Agra Fort|Mehtab Bagh",
    "Petha and marble inlay",
    "Plan monument visits around opening days.",
  ],
  [
    "Kolkata",
    "West Bengal",
    "Cultural",
    22.57,
    88.36,
    "November – February",
    "Victoria Memorial|Kumartuli|College Street",
    "Bengali sweets and clay sculpture",
    "Combine neighbourhood walks with metro rides.",
  ],
  [
    "Mumbai",
    "Maharashtra",
    "Cultural",
    18.93,
    72.83,
    "November – February",
    "Gateway of India|Kala Ghoda|Marine Drive",
    "Vada pav and Art Deco architecture",
    "Allow extra time for cross-city journeys.",
  ],
  [
    "Delhi",
    "Delhi",
    "Historical",
    28.61,
    77.21,
    "October – March",
    "Humayun’s Tomb|Qutub Minar|Lodhi Garden",
    "Chaat and Mughal architecture",
    "Group sights by metro line.",
  ],
  [
    "Puri",
    "Odisha",
    "Spiritual",
    19.81,
    85.83,
    "October – February",
    "Puri Beach|Jagannath Temple precinct|Raghurajpur",
    "Odia thali and pattachitra painting",
    "Respect entry restrictions at religious sites.",
  ],
];
const local = [
  "Goan fish curry and Konkani music",
  "Siddu and Kullu weaving",
  "Appam and Kerala mural art",
  "Dal baati and block printing",
  "Tea tasting and momos",
  "Kashmiri kahwa and papier-mâché",
  "Garhwali thali and evening aarti",
  "Banarasi kachori and silk weaving",
  "Island seafood and coastal crafts",
  "Kerala meals and tea gardens",
  "Nilgiri tea and hill markets",
  "Ker sangri and desert folk music",
];
const guides = [
  ...original.map((d, i) => ({ ...d, food: local[i] })),
  ...extensions.map(
    (
      [name, state, category, lat, lon, bestTime, stops, food, travelTips],
      i,
    ) => ({
      id: i + 13,
      name,
      state,
      location: state,
      category,
      coordinates: [lat, lon],
      bestTime,
      thingsToDo: stops.split("|"),
      food,
      travelTips,
      price: [14500, 7900, 11900, 12500, 11200, 6500, 7200, 9800, 7900, 6200][
        i
      ],
      rating: 4.5,
      description:
        "Explore " +
        name +
        " through " +
        stops.split("|").join(", ") +
        ". Make time for " +
        food.toLowerCase() +
        ".",
    }),
  ),
].map((d) => ({
  ...d,
  landmark: require("./landmarks.json")[d.name],
  duration: d.name === "Ladakh" ? 6 : 3,
  featured: [1, 2, 3, 4, 5, 6].includes(d.id),
  transport: ["Hill Station", "Adventure", "Nature"].includes(d.category)
    ? "Use a local bus or hired car between towns. Confirm mountain road conditions before departure."
    : "Use local public transport for longer journeys and explore central neighbourhoods on foot.",
  stay:
    "Compare guesthouses and small hotels near " +
    d.thingsToDo[0] +
    "; check access and cancellation terms before booking.",
}));
const themes = [
  "Adventure",
  "Honeymoon",
  "Family",
  "Luxury",
  "Budget",
  "Beach",
  "Mountain",
  "Wildlife",
  "Spiritual",
  "Cultural",
];
const packages = themes.map((category, i) => {
  const d = guides.find(
    (x) => x.id === [13, 3, 14, 4, 18, 1, 16, 10, 8, 19][i],
  );
  return {
    id: i + 1,
    name: [
      "Leh and the Indus Valley",
      "A Kerala backwater escape",
      "Shimla with the family",
      "A palace weekend in Jaipur",
      "Agra by rail",
      "Goa by the sea",
      "Monasteries of Sikkim",
      "Munnar and Eravikulam",
      "Varanasi at dawn",
      "Kolkata’s artisan quarters",
    ][i],
    category,
    destinationId: d.id,
    price: d.price * (i === 3 ? 3 : 1),
    duration: d.duration,
    description: d.description,
    included: ["Suggested lodging", "Local orientation walk"],
    excluded: ["Travel to the destination", "Meals and entry fees"],
    itinerary: Array.from(
      { length: d.duration },
      (_, n) =>
        d.thingsToDo[n % d.thingsToDo.length] + " and time to explore nearby.",
    ),
  };
});
const blogs = [
  {
    id: 1,
    title: "Three days in the Pink City",
    summary: "A neighbourhood-first plan for Jaipur.",
    body: "Begin in the old city before the bazaars fill. Pair Hawa Mahal with City Palace and leave the afternoon free for a block-printing workshop.\n\nSpend your second morning at Amber Fort. Keep the third day for markets and a slower lunch before your departure.",
    destinationId: 4,
  },
  {
    id: 2,
    title: "A slower route through Kerala",
    summary: "Leave room between the hills and the backwaters.",
    body: "Plan separate nights for the coast and the tea hills. A short-looking map distance can take much of a day on winding roads.\n\nChoose a walking trail near your stay and ask your host about seasonal dishes. Check the weather locally before heading out.",
    destinationId: 3,
  },
];
async function seed() {
  await transaction(async () => {
    for (const [name, rows] of Object.entries({
      destinations: guides,
      packages,
      blogs,
      reviews: [
        {
          id: 1,
          name: "Mira",
          city: "Mumbai",
          text: "Keeping the fort visits on separate days made our Jaipur trip easier to follow.",
          published: true,
          sample: true,
        },
        {
          id: 2,
          name: "Arun",
          city: "Pune",
          text: "We could see our food and transport expenses together before leaving.",
          published: true,
          sample: true,
        },
      ],
    }))
      if (await read(name, null) === null) await write(name, rows);
  });
}
module.exports = { seed };
if (require.main === module) {
  require("./storage").initialize().then(seed).then(()=>console.log("TravelIndia catalog ready.")).catch(()=>{console.error("Database initialization failed.");process.exitCode=1}).finally(require("./storage").close);
}
