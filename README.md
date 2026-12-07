# TravelIndia

An India travel planner with 22 destination guides, ten sample packages, saved itineraries, INR expense tracking, demo bookings and role-protected administration. Express serves both the API and the compiled React/Vite site in production. SQLite keeps application data on disk.

**Live demo** · _Add your approved public URL here._

See the [production-readiness audit](docs/production-readiness.md) for the verified workflows, release checks and remaining deployment checks.

## Start on Windows

Install Node.js 24 LTS. Open the existing folder in VS Code with `code D:\TravelIndia`. Use two PowerShell terminals. If the site is already running, use the existing terminals or press Ctrl+C in them before restarting.

If a second startup reports that port 5000 is in use, open the [API health check](http://localhost:5000/api/health). If it returns `"ok": true`, you can use the running API. If both services are running, open [the website](http://localhost:5173).

**Terminal 1 — API**

```powershell
cd D:\TravelIndia\server
npm.cmd ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm.cmd run seed
npm.cmd start
```

**Terminal 2 — website**

```powershell
cd D:\TravelIndia\client
npm.cmd ci
npm.cmd run dev -- --port 5173 --strictPort --open
```

For a new install, the example environment runs the complete demo without API keys. `npm.cmd run seed` is safe to repeat.

Open [TravelIndia](http://localhost:5173) or the [API health check](http://localhost:5000/api/health). By default Vite proxies requests to port 5000. Leave `VITE_API_URL` blank to use the proxy. If a previous `client/.env.local` points to a different server, update it and restart Vite.

## Demo account and admin setup

1. Open [/register](http://localhost:5173/register) and register a traveler with a password of your choice. Register a second account for the administrator if you want to demonstrate both roles.
2. In a trusted local terminal, promote the registered account. Replace the example email with the account you control.

   ```powershell
   cd D:\TravelIndia\server
   npm.cmd run operator -- promote your-admin@example.com
   ```

3. Sign in again. Open your name in the navbar, then **Open administration**, or visit [/admin](http://localhost:5173/admin). Public registration always creates a traveler. The API checks the stored role on every admin request.
4. With SMTP configured, use **Forgot password** for email recovery. For a local demo without SMTP, the operator can issue a one-time, 15-minute reset link after verifying the account owner. Keep this link private.

   ```powershell
   npm.cmd run operator -- reset your-admin@example.com
   ```

There are no built-in administrator credentials. Signup validates email syntax. Verify account ownership independently before granting administration rights.

In **Administration → destinations**, use **Delete destination** to remove an unused guide permanently. Guides linked from a wishlist, itinerary, package, booking or journal entry retain their original URLs. Use **Archive** to retire a guide while keeping its saved references.

## Traveler and administrator features

- **Discover** offers search, category and region filters, sorting, pagination and optional proximity sorting. Guides cover attractions, food, transport, accommodation, estimates, duration and maps.
- **Packages** has ten travel themes, price and destination filters, and daily itineraries. **Demo booking** collects dates and lead traveler details, calculates the price on the server, creates a reference and supports cancellation before arrival. Confirmations can be printed or saved as PDF.
- **Trip planner** supports Gemini, a labeled offline planner and manual editing. Save activities, stays, food suggestions, estimates and tips, edit day destinations, add categorized expenses, share the itinerary text or export a PDF. Existing browser-local drafts remain importable.
- **Traveler dashboard** shows profile settings, wishlist, trips, expenses, upcoming demo trips and booking history. **Administration** manages travelers, destinations, image URLs, featured destinations, packages, reviews, bookings, contact messages and subscribers. Archiving keeps historical references available.
- **Homepage** includes seasonal suggestions, featured escapes, packages, FAQs, sample reviews, newsletter signup and contact navigation. Public pages include stays, dining, travel journal, privacy, terms, credits and a missing-page screen.
- **Security** uses scrypt password hashes, hashed session tokens, HTTP-only browser session cookies, backend authorization, expiry, rate limits, input validation, browser-origin checks and security headers. Recovery revokes existing sessions.

## Project structure

| Path | Purpose |
| --- | --- |
| `client/src/pages` | Existing pages, trip editor and new Portal screens |
| `client/src/components` | Navbar, homepage, AI results, Leaflet map and footer |
| `client/src/services` | Session handling, catalog, API client and TypeScript booking estimate |
| `client/public/places`, `client/src/data/credits.json` | Wikimedia destination photographs and licenses |
| `server/index.js`, `planner.js`, `portal.js` | REST routes, authorization, bookings and recovery |
| `server/storage.js`, `seed.js`, `landmarks.json`, `itinerary.js` | SQLite persistence, demo catalog, attraction locations and offline generation |
| `server/operator.js` | Trusted operator commands |
| `server/*.test.js`, `client/scripts/browser-test.mjs` | API tests and Chromium workflow checks |

## Environment and data

| Variable | Purpose |
| --- | --- |
| `PORT` | API port, default 5000 |
| `CLIENT_URL` | Local default `http://localhost:5173`. Production requires the public HTTPS origin. A trailing slash is accepted. |
| `DATA_DIR` | Writable absolute directory, default `server/data` |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Optional server-side AI credentials and model |
| `SMTP_URL`, `MAIL_FROM` | Optional authenticated SMTP connection and verified recovery sender |
| `NODE_ENV` | Set to `production` on the HTTPS deployment |
| `TRUST_PROXY_HOPS` | Set to 1 only behind a single trusted reverse proxy |
| `VITE_SUPPORT_EMAIL`, `VITE_INSTAGRAM_URL`, `VITE_LINKEDIN_URL` | Optional verified public contact channels displayed in the footer |
| `VITE_API_URL` | Optional public API origin. Frontend variables must contain only public values. |

SQLite stores document collections for users, sessions, trips, wishlists, catalog content, bookings, messages and newsletter subscriptions. On first use it imports legacy account and planner JSON from the selected data directory in a transaction. Original files remain available. Seeding is idempotent. Old booking inquiries without ownership remain admin-only. Run one service instance per database. Back up using SQLite's backup tools or stop the service before copying the entire directory including any journal files.

## Test and build

```powershell
cd D:\TravelIndia\server
npm.cmd test
npm.cmd audit
cd D:\TravelIndia\client
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
npm.cmd run test:browser
npm.cmd audit
```

The GitHub Actions workflow runs these checks on pushes and pull requests. The local audit tested the lockfiles independently of the working installation. Type checking covers TypeScript sources. JSX is checked through linting, the production build and browser tests. Browser tests start a temporary server with isolated data and optional integrations disabled. Install Chrome or set `CHROME_PATH` to a Chromium executable. Set `CAPTURE_SCREENSHOTS=1` to regenerate the screenshots during the browser test.

## Deploy the full stack on Render

1. Push the reviewed repository to your GitHub account. Exclude local environment files, databases, accounts and installers.
2. Create a Node web service, with the repository root as the working directory. Use Node 24 or newer. Set the build command to `npm ci --prefix server && npm ci --include=dev --prefix client && npm run build --prefix client` and the start command to `npm start --prefix server`.
3. Attach a persistent disk at `/var/data`. Set `DATA_DIR=/var/data/travelindia`. Render requires a paid disk-capable service for this setup. Review the cost before provisioning. [Render persistent disk documentation](https://render.com/docs/disks)
4. Set `NODE_ENV=production` and `CLIENT_URL` to your exact public HTTPS origin. Leave `VITE_API_URL` empty. Set optional AI and mail secrets only in the backend environment. Configure the health check as `/api/health`. It queries SQLite and returns 503 if the collection table is unavailable. Set `TRUST_PROXY_HOPS=1` only after confirming there is exactly one trusted proxy between clients and Express.
5. Deploy when authorized. Express serves the frontend, SPA deep links, sitemap and APIs on one origin. The service seeds the database on first boot. Use a reviewed backup/restore procedure if transferring real accounts.
6. Register your administrator, then use the trusted service shell to run `cd server && npm run operator -- promote your-admin@example.com`. Verify sign-in, restart persistence, recovery email, backups and the complete booking flow on the public host before adding the live link.

## Database backup and restore

From the server directory, set `DATA_DIR` to the same absolute directory as the running service. Back up to a new private path, outside the repository. The built-in SQLite backup operation supports a live database.

```powershell
cd D:\TravelIndia\server
$env:DATA_DIR = 'D:\TravelIndia\server\data'
$env:BACKUP_FILE = Join-Path $env:USERPROFILE ('travelindia-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.sqlite')
node -e "const {DatabaseSync,backup}=require('node:sqlite'),path=require('node:path'),fs=require('node:fs'); const file=process.env.BACKUP_FILE; if(fs.existsSync(file))throw Error('Choose a new backup path'); const db=new DatabaseSync(path.join(process.env.DATA_DIR,'travelindia.sqlite'),{readOnly:true}); backup(db,file).finally(()=>db.close())"
node -e "const {DatabaseSync}=require('node:sqlite'); const db=new DatabaseSync(process.env.BACKUP_FILE,{readOnly:true}); const result=db.prepare('PRAGMA integrity_check').get().integrity_check; db.close(); console.log(result); if(result!=='ok')process.exitCode=1"
```

Store backups privately off the deployment disk. To restore, place the checked backup in a **new, empty directory** as `travelindia.sqlite`. Stop the service, set `DATA_DIR` to this new directory, restart and verify the health check, sign-in and a saved itinerary. Keep the previous directory until you have confirmed the restoration.

## Screenshots

![TravelIndia homepage](docs/screenshots/home.png)

![TravelIndia administration](docs/screenshots/administration.png)

## Integration limits

All prices and sample reviews are illustrative. Bookings create no payment or supplier reservation. Weather cards describe seasonal conditions. Remote map tiles, videos and external links require internet access. Wikimedia image sources and licenses are on the credits page. Verify rights to the pre-existing artwork, contact information and branding before publishing. Google sign-in, live weather, supplier inventory, payment processing and newsletter delivery are not configured.
