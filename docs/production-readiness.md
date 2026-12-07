# TravelIndia release audit

This report covers the earlier SQLite release. The current PostgreSQL setup, migration, deployment configuration and test commands are in the [README](../README.md).

The audit used isolated databases for all account creation, admin changes, bookings, restarts and recovery tests. A separate read-only SQLite quick check returned `ok` for the existing workspace database. The revised API and Vite frontend also responded on local ports 5000 and 5173.

## Coverage

| Area | Routes and data | Verification |
| --- | --- | --- |
| Home and navigation | Home, discovery search, featured guides, mood matcher, Ani, inquiry dialog, FAQ, reviews, newsletter, header and footer | Exercised suggestions, keyboard dismissal, a guest inquiry and newsletter signup. Checked internal link destinations across the rendered site. |
| Explore and editorial content | Explore, destination listings and details, packages and details, blog and stories, stays, restaurants, about, contact, credits, terms and privacy | Opened all 22 seeded guides, ten packages and two stories. Exercised filtering, sorting, pagination, searches, contact submission, unavailable records and the missing-page response. |
| Accounts | Register, login, logout, forgot/reset, dashboard and wishlist. Users, session hashes and recovery records in SQLite | Registered and signed in, updated a profile, saved a guide, signed out and signed in with a replacement password. Verified one-time recovery, expiry, revocation, owner isolation and backend role checks. |
| Itineraries | Manual editor, AI draft, saved trips, map, expenses, copy, PDF and print | Created a three-day Jaipur trip, added Amber Fort and City Palace, edited the first activity and entered INR 250.50 and INR 120.25. After refresh and a backend process restart, the two activities and INR 370.75 total were present. Rendered the saved itinerary to PDF and checked the separate downloadable draft PDF. |
| AI service | Backend Gemini adapter, guide-based generator and browser fallback | Exercised the no-key path in the browser. Tested the provider contract, malformed replies and an outage using local fixtures. Applied the planner's storage limits to provider output and used trusted catalog coordinates. Separated the trip budget from estimated cost. |
| Demo bookings | Package or destination quote, traveler details, review, confirmation, history and cancellation | Verified round-trip editing, server pricing, repeat-confirmation handling, owner-scoped records, cancellation and printable confirmation. Guest inquiries are separate admin records. |
| Administration | Users, destinations, images, feature flags, packages, bookings, moderated reviews, messages and subscribers | Visited all seven sections. Exercised destination create/edit/delete and reference protection, review publication, contact resolution and unsubscribe. Confirmed that promotion invalidates old sessions and recovery links. |
| Release and data | Express static entry, SPA routing, health, sitemap, error responses, document collections, legacy import and backups | Clean lockfile install, production build, production-mode local smoke test, SQLite integrity check, repeat seeding and a live SQLite backup reopened for record verification. |

## Executed checks

| Check | Result |
| --- | --- |
| Server `npm test` | 16 passed, zero failed and zero skipped. The startup regression test launches a second API on an occupied port and confirms the original API stays healthy. |
| Client `npm run lint` | Passed |
| Client `npm run typecheck` | Passed for configured TypeScript sources. Most frontend code is JSX. |
| Client `npm run build` | Passed in the workspace and in the clean Node 24.23.0 release installation |
| Client `npm run test:browser` | Passed on the clean installation. Chromium visited 27 representative routes at widths of 375, 390, 768 and 1440 pixels, opened 34 published detail pages and checked 117 distinct internal link targets. The sweep reported zero unexpected application console errors, uncaught page errors or horizontal overflow on the tested routes. |
| Client and server `npm audit` | Both dependency graphs reported zero known vulnerabilities at audit time. |
| Local production configuration | Healthy database, static HTML, public detail routes, sitemap, private API guard, real HTTP 404 responses and cookie-only registration with Secure, HttpOnly and SameSite=Lax passed. |
| Git publication inventory | Environment examples, lockfiles and source included. Local credentials, databases, dependencies, generated bundles and installers excluded. No recognized credential patterns found in the scanned release text. |

## Changes made during the audit

- **Server.** Updated `server/index.js`, `portal.js`, `planner.js`, `storage.js`, `operator.js` and `itinerary.js`. Added `server/config.js` for origin, calendar date and email validation. Corrected booking retries, recovery and admin transactions, archived-guide handling, AI output validation, rate limits, readiness and deep-link status codes.
- **Client.** Updated Home, Auth, Explore, Hotels, Restaurants, the Portal booking/journal/admin screens and the trip editor/library. Updated the navbar, AI form and result, Ani assistant, mood matcher, map, hash navigation, API error handling and export helpers. Kept the existing layouts, typography and branding.
- **Tests and release.** Extended `server/portal.test.js` and `client/scripts/browser-test.mjs`. Added `server/storage.test.js` and `.github/workflows/checks.yml`. Updated the root Git exclusions and README. Initialized the local Git repository.

## Remaining deployment checks

The local release is intended for one Express instance on a persistent disk. SQLite stores each collection as a JSON document. High-volume writes and multiple replicas require a different persistence design. Exercise a restore using a private deployment backup before accepting real travelers.

The browser tests ran in desktop Chromium with responsive viewports and external requests blocked. Physical iOS/Android devices, Safari, Firefox, every possible form permutation, external map tiles, third-party media and native share dialogs were outside that run. The local production smoke checked HTTPS configuration and cookie attributes on loopback. Public TLS termination, proxy configuration, hosted disk retention and the GitHub-hosted workflow require a real deployment or repository push.

Live Gemini calls and delivery to a real SMTP inbox require configured credentials. The demo works with both unset. Bookings simulate reservations, prices are estimates and newsletter signup records subscriptions. No supplier, payment or newsletter delivery service is connected. Verify rights to the original branding and inherited assets before public release. For setup, environment variables, operator commands, backups and deployment, see the [project README](../README.md).
