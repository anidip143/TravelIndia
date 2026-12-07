# Implementation files

This inventory covers the source changes to the expanded TravelIndia site. Generated bundles, installed dependencies, private accounts and local configuration are excluded.

## Added

- **Backend** — `server/portal.js`, `server/portal.test.js`, `server/seed.js`, `server/landmarks.json`, `server/itinerary.js`, `server/operator.js`.
- **Traveler, admin and information screens** — `client/src/pages/Portal/Account.jsx`, `Admin.jsx`, `Travel.jsx`, `Information.jsx`, `Shared.jsx`, `actions.jsx`, `Portal.css`.
- **Client services** — `client/src/services/catalog.jsx`, `usePlaces.js`, `publicContacts.js`, `quote.ts`; `client/src/components/PageMeta.jsx`; `client/src/styles/fonts.css`.
- **Photos and licensing** — `client/src/data/credits.json`, 16 destination images under `client/public/places/`, and the DM Sans, Playfair Display and Poppins licenses under `client/public/licenses/`.
- **Verification, deployment and portfolio** — `.node-version`, `client/tsconfig.json`, `client/public/robots.txt`, `client/scripts/browser-test.mjs`, this inventory and `docs/screenshots/{home,administration}.png`.

## Updated

- **Backend** — `server/index.js`, `server/planner.js`, `server/storage.js`, `server/planner.test.js`, `server/package.json`, `server/package-lock.json`, `server/.env.example`.
- **Application shell and build** — `client/src/App.jsx`, `client/src/main.jsx`, `client/src/index.css`, `client/index.html`, `client/vite.config.js`, `client/package.json`, `client/package-lock.json`, `client/.env.example`.
- **Existing pages** — Home (JSX and CSS), Auth (JSX and CSS), Contact (JSX), Explore (JSX), DestinationDetails (JSX and CSS), and the TripPlanner page, Library, Editor and Workspace styles under `client/src/pages/`.
- **Existing components** — Navbar, Footer, AITripForm, AITripResult, AniAssistant, JourneyMatcher and Map, including map styles, under `client/src/components/`.
- **Shared data and services** — `client/src/data/destinations.js`, `client/src/services/auth.js`, `api.js`, `planner.js` and `client/src/utils/generatePDF.js`.
- **Project documentation and exclusions** — `README.md` and `.gitignore`.
