# TravelIndia

![React](https://img.shields.io/badge/React-19-blue?logo=react)
![Vite](https://img.shields.io/badge/Vite-Frontend-646CFF?logo=vite)
![Node.js](https://img.shields.io/badge/Node.js-24-green?logo=node.js)
![Express](https://img.shields.io/badge/Express.js-Backend-black?logo=express)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-4169E1?logo=postgresql)
![Gemini AI](https://img.shields.io/badge/Gemini-AI-4285F4?logo=google)
![Vercel](https://img.shields.io/badge/Vercel-Deployed-black?logo=vercel)
![Render](https://img.shields.io/badge/Render-Backend-46E3B7?logo=render)
![Neon](https://img.shields.io/badge/Neon-PostgreSQL-00E599)


India travel planner built with React/Vite, Express, Gemini and PostgreSQL. The site includes destination guides, demo packages, private itineraries, budgets, booking inquiries and role-protected administration.


## Live Demo

- **Live Website:** [TravelIndia](https://travel-india-henna.vercel.app)
- **Backend API:** [API Health Check](https://travelindia-api.onrender.com/api/health)
- **GitHub Repository:** [Source Code](https://github.com/anidip143/TravelIndia)

> Note: The backend is hosted on Render's free plan. The first request after inactivity may take longer than usual.


## Configure Neon and migrate existing data

1. In your Singapore Neon project, choose the intended empty database/branch. Under **Connect**, choose the application role and enable **connection pooling**. Copy the PostgreSQL connection string including its TLS parameters. The role must be able to create and update the collections table. [Neon connection guide](https://neon.com/docs/connect/connect-from-any-app)
2. Use Node 24 LTS. Install the server and open its private configuration in PowerShell.

```powershell
cd D:\TravelIndia\server
npm.cmd ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
```

3. Set `DATABASE_URL` to the Neon connection string in that file. Set `CLIENT_URL=http://localhost:5173` for local development. Preserve any existing Gemini and recovery settings. Keep connection strings out of frontend variables, Git and chat.
4. Stop writes to the old SQLite application before the final copy (Ctrl+C in the old API terminal). Keep a private backup. Run the import **before first API startup or seeding** so edited catalog entries and existing IDs take precedence.

```powershell
cd D:\TravelIndia\server
npm.cmd run migrate:sqlite -- "D:\TravelIndia\server\data\travelindia.sqlite"
```

The command opens SQLite read-only, checks integrity and imports every named collection under a consistent source snapshot. PostgreSQL stores documents in `collections(name text primary key, document jsonb not null)`. The import checks JSON values against the source before commit. Identical records can be retried. A conflicting record or unrelated target collection aborts the import. Choose a new empty branch if a target already has independent data. Keep SQLite as the rollback point. Once new writes reach PostgreSQL, switching back to the old file requires reconciling those writes.

## Start locally

**API terminal**

```powershell
cd D:\TravelIndia\server
npm.cmd start
```

**Website terminal**

```powershell
cd D:\TravelIndia\client
npm.cmd ci --include=dev
npm.cmd run dev -- --port 5173 --strictPort --open
```

Open [TravelIndia](http://localhost:5173) and the [API health check](http://localhost:5000/api/health). Startup initializes the schema and seeds missing demo collections. To initialize explicitly, run `npm.cmd run seed` from the server directory. Validate an existing account, saved itinerary and booking after cutover. Browser cookies belong to their issuing site. Sign in again when moving from localhost to the public domain.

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

## Environment variables

| Variable | Where | Value |
| --- | --- | --- |
| DATABASE_URL | Server | Required pooled PostgreSQL URL. Use Neon's TLS-enabled connection string. |
| CLIENT_URL | Server | Exact frontend origin. Production requires HTTPS. Used for CORS, origin checks and password reset links. |
| PORT | Server | 5000 locally. Render supplies the production port. |
| NODE_ENV, TRUST_PROXY_HOPS | Render | production and 1 for the single trusted ingress configuration. Recheck the forwarding chain if adding proxies. |
| GEMINI_API_KEY, GEMINI_MODEL | Server | Optional Gemini key and model. The guide-based planner is available without a key. |
| SMTP_URL, MAIL_FROM | Server | Optional authenticated SMTP endpoint and verified sender. Use a provider/port reachable from Render. |
| VITE_API_URL | Client | Leave empty for the Vite and Vercel proxies. An explicit public API origin is supported for same-site deployments. |
| VITE_SUPPORT_EMAIL, VITE_INSTAGRAM_URL, VITE_LINKEDIN_URL | Client | Optional public contact details. |
| TEST_DATABASE_URL | Tests | Dedicated local PostgreSQL maintenance database named travelindia_test. Requires CREATEDB. |

## Checks

CI runs PostgreSQL 17 as a disposable service. Each server test suite and the browser suite creates its own random database, passes it to child processes, then drops that database. For a local test service with Docker, run:

```powershell
docker run --name travelindia-pg-test --rm -d -p 127.0.0.1:55432:5432 -e POSTGRES_PASSWORD=local-fixture -e POSTGRES_DB=travelindia_test postgres:17
$env:TEST_DATABASE_URL = 'postgresql://postgres:local-fixture@127.0.0.1:55432/travelindia_test'
cd D:\TravelIndia\server
npm.cmd test
npm.cmd audit
cd ..\client
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
npm.cmd run test:browser
npm.cmd audit
docker stop travelindia-pg-test
```

Browser tests use Chrome on Windows. Set CHROME_PATH for another Chromium executable. Type checking covers configured TypeScript files. The browser suite exercises the compiled JSX application.

## Deploy with Render and Vercel

1. After reviewing the changes and approving publication, make the revised files available in the GitHub branch that both hosts will use. Migrate the data before enabling Render. Reserve or choose the stable Vercel production hostname.
2. In Render, choose **New → Blueprint**, select the TravelIndia repository and root `render.yaml`. This configures a Singapore Free Node web service with the repository root as its working directory. Build command: `npm ci --prefix server --omit=dev`. Start command: `npm start --prefix server`. Health path: `/api/health`. The backend seed reads catalog data from the repository's client directory. Set DATABASE_URL and CLIENT_URL at the prompts and add optional Gemini and SMTP variables in Environment. PostgreSQL provides persistence without a Render disk.
3. Copy the actual Render HTTPS hostname. Edit both external destinations in `client/vercel.json` to that hostname before deploying the frontend. The example hostname must be replaced with your own. Public API traffic and the sitemap pass through these rewrites. [Vercel rewrites](https://vercel.com/docs/rewrites)
4. Import the same repository into Vercel. Select **Vite**, root directory **client**, install command `npm ci --include=dev`, build command `npm run build`, output directory **dist**. Use the Hobby plan if eligible. Leave VITE_API_URL unset. Deploy after approval.
5. Set Render CLIENT_URL to the exact stable Vercel production origin and restart if it changed. Visit `/api/health` on both hosts. Sign in on Vercel, refresh a private dashboard, create and reopen a trip, test a deep link, and confirm logout. The browser sends requests to its own origin and receives the API's Secure, HttpOnly cookie there. Preview domains need their own backend/origin configuration.
6. Test Gemini with your actual key and verify recovery email delivery before advertising these integrations. Render Free services can sleep, and free web services block outbound SMTP on ports 25, 465 and 587. Configure a supported alternative port with your mail provider or use the private operator recovery workflow. Review current platform quotas and eligibility before launch. [Render Free limits](https://render.com/docs/free)

## Screenshots

![TravelIndia homepage](docs/screenshots/home.png)

![TravelIndia administration](docs/screenshots/administration.png)

## Integration limits

All prices and sample reviews are illustrative. Bookings create no payment or supplier reservation. Weather cards describe seasonal conditions. Remote map tiles, videos and external links require internet access. Wikimedia image sources and licenses are on the credits page. Verify rights to the pre-existing artwork, contact information and branding before publishing. Live weather, supplier inventory, payment processing and newsletter delivery are not configured.
## Continue with Google

In Google Cloud Console, configure Google Auth Platform branding and audience. In Clients, create a **Web application** OAuth client. Add the exact authorized JavaScript origins `https://travel-india-henna.vercel.app` and, for local development, `http://localhost:5173`. For an external app in Testing, add the intended test users. Publish the audience when ready for public use. This implementation uses the Google Identity Services popup with a JavaScript callback and requires only the client ID.

Set `GOOGLE_CLIENT_ID` to the web client's value in Render → TravelIndia API → Environment and optionally in local `server/.env`. Set production `CLIENT_URL=https://travel-india-henna.vercel.app` and leave Vercel `VITE_API_URL` empty to use the existing same-origin rewrite. Deploy both revised services and restart the local backend after changing its environment. The button appears on login and registration when configured. Verify with a test Google account on the published origin, refresh the dashboard, and sign out.

Google verifies the browser identity. Express verifies the signed ID token, audience, issuer, expiry, verified email and browser nonce before creating the existing HTTP-only TravelIndia session. Returning accounts are matched by Google's stable subject. An email already belonging to a password account continues to use password sign-in. New Google accounts receive the traveler role. Google-only accounts use Google's account recovery. [Google Identity Services setup](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid)
