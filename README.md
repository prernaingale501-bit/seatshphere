# SeatSphere

[Public GitHub repository](https://github.com/prernaingale501-bit/seatshphere)

[Live demo](https://prernaingale501-bit.github.io/seatshphere/)

SeatSphere brings movie discovery, cinema comparison and simulated ticket booking into one React application. The initial Mumbai view covers Mumbai, Thane and Navi Mumbai. All listings, bookings, payments, alerts and seat scores are demo data or simulations.

## Run locally

Use Node.js 20.19+ or 22.12+ with npm.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. Run `npm run build` for TypeScript checks and the production bundle, then `npm run preview` to inspect that bundle. Configure the production static host to serve `index.html` for client-side routes. `npm run build:pages` builds for the GitHub Pages project subpath.

```sh
npx playwright install chromium
npm test
```

To use a Chromium-based browser already installed locally, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to its executable path. The browser suite covers movie and cinema discovery, price eligibility, mixed-category pricing, WebGL seat picking and camera controls, seat previews, show switching, WebGL fallback, mobile layout, partner application and approval, catalog and inventory management, support, price alerts, referrals, checkout, payment retries, and PDF download.

## Project structure

```text
seatsphere/
├── public/
│   └── art/
│       ├── cinema.jpg
│       ├── horizon.jpg
│       ├── poster-1.jpg
│       ├── poster-2.jpg
│       ├── poster-3.jpg
│       ├── poster-4.jpg
│       ├── poster-5.jpg
│       └── poster-6.jpg
├── src/
│   ├── app/
│   │   └── App.tsx
│   ├── assets/
│   ├── components/
│   │   ├── CatalogCards.tsx
│   │   ├── Trailer.tsx
│   │   └── ui.tsx
│   ├── constants/
│   ├── data/
│   │   └── mock/
│   │       ├── bookings.ts
│   │       ├── cinemas.ts
│   │       ├── coupons.ts
│   │       ├── localities.ts
│   │       ├── movies.ts
│   │       ├── notifications.ts
│   │       ├── offers.ts
│   │       ├── prices.ts
│   │       ├── reviews.ts
│   │       ├── seats.ts
│   │       ├── shows.ts
│   │       ├── ticketCategories.ts
│   │       └── users.ts
│   ├── features/
│   │   ├── booking/
│   │   │   ├── BookingTotals.tsx
│   │   │   └── cancellation.ts
│   │   ├── checkout/
│   │   ├── cinemas/
│   │   ├── movies/
│   │   ├── offers/
│   │   │   └── quote.ts
│   │   ├── payments/
│   │   │   └── simulate.ts
│   │   ├── price-comparison/
│   │   │   └── engine.ts
│   │   ├── seat-selection/
│   │   │   ├── three/
│   │   │   │   ├── AuditoriumScene.tsx
│   │   │   │   ├── CameraControls.tsx
│   │   │   │   ├── CinemaSeat3D.tsx
│   │   │   │   ├── Experience.tsx
│   │   │   │   ├── TheatreInterior.tsx
│   │   │   │   ├── walkLayout.ts
│   │   │   │   └── WalkthroughCamera.tsx
│   │   │   ├── appearance.ts
│   │   │   ├── auditorium.ts
│   │   │   ├── BestSeatFinder.tsx
│   │   │   ├── CinemaSeatMap2D.tsx
│   │   │   ├── recommend.ts
│   │   │   ├── scoring.ts
│   │   │   ├── SeatDetails.tsx
│   │   │   ├── seats.css
│   │   │   └── ShowtimeSelector.tsx
│   │   ├── showtimes/
│   │   │   └── labels.ts
│   │   └── users/
│   ├── hooks/
│   │   ├── prices.ts
│   │   └── store.ts
│   ├── layouts/
│   │   └── Shell.tsx
│   ├── pages/
│   │   ├── BookingFlow.tsx
│   │   ├── Cinemas.tsx
│   │   ├── Compare.tsx
│   │   ├── Extras.tsx
│   │   ├── Home.tsx
│   │   ├── Movies.tsx
│   │   ├── SeatSelectionPage.tsx
│   │   └── Tickets.tsx
│   ├── services/
│   │   ├── api/
│   │   │   ├── config.ts
│   │   │   └── contracts.ts
│   │   └── repositories/
│   │       └── index.ts
│   ├── store/
│   │   └── index.ts
│   ├── types/
│   │   └── index.ts
│   ├── utils/
│   │   └── format.ts
│   ├── main.tsx
│   └── styles.css
├── tests/
│   ├── journeys.spec.ts
│   └── seat-experience.spec.ts
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── package-lock.json
├── playwright.config.ts
├── README.md
├── tsconfig.json
└── vite.config.ts
```

## Demo inventory and comparison

The catalog contains 22 fictional movies and 32 demo cinemas across three cities. Some familiar operator names appear as text, while venue records, addresses, prices and ratings are illustrative. Six original poster images are reused as replaceable demo art. Schedules cover seven dates and provide multiple languages, formats, screens and ticket categories. Seat maps include intentionally sold-out shows and individual booked or unavailable seats. The clock uses India time. The rolling schedule allows same-day demo showtimes to be replayed for testing.

The showtime repository filters the complete selected-city inventory by movie, date and any optional locality, language, format or time range. The price repository reads the same seat inventory as the seat picker, removes booked and unavailable seats, applies the category filter and drops shows with no eligible seats. It uses the minimum available seat price per show and sorts the complete result by price for the city minimum. Cinema and showtime counts reflect eligible results. The homepage and movie details use this same comparison. Best value divides the cinema rating by the eligible ticket price. Distance is a fixed demo estimate.

## Try the interactive auditorium

1. Open **Compare Prices**, choose a movie, open a show and choose **Select seats**. The **2D Map** opens first. Select an available seat, change categories, and try **Find Best Seats** to highlight an available adjacent block.
2. Open **3D View** to start the **Walkthrough** at the theatre entrance. Use WASD, arrow keys, or hold an on-screen arrow to walk. Drag to look around and toggle **Showtime lights** to dim the room. **Back to entrance** resets your position. Switch to **Seat overview** for orbit, zoom, pan, top view, and selected-seat focus. Click or tap a chair in either mode to select or deselect it.
3. Select two seats, then choose **View From My Seat** and switch between them in the preview. Compare their estimated distances, angles and screen coverage. Changing showtimes opens the inventory for the new show.
4. Continue to checkout to verify that seat prices, fees, taxes and any coupon discount match the booking total.

The 3D module loads when the user opens the canvas or first-person preview. It uses React Three Fiber and Drei with shared, instanced chair meshes, one seat-label texture per canvas and on-demand frames. On browsers without usable WebGL, the interface offers a return to the working 2D map.

### Estimated seat scores

Each hall has a mock curved screen, variable-length rows and an elevation for each row. The score starts at 100 and deducts for deviation from a 41° horizontal viewing angle, lateral offset, off-centre angle, vertical sightline and distance from the preferred row. Premium categories can earn a small comfort bonus. Scores are clamped to 0–100 and described as Excellent (85–100), Very Good (75–84), Good (60–74), Average (40–59) or Poor (below 40). Screen coverage is the horizontal screen angle as a share of the modelled 78° first-person field of view.

The finder ranks available runs within the same row and aisle section. Overall, budget, premium, couple, family and group options apply their own weighting to sightline, price, comfort or aisle access. A sold or otherwise unavailable seat cannot enter a recommendation. The score and the first-person camera both use the same coordinates and screen dimensions. Per-show category overrides live on the show record and are resolved by `src/data/mock/prices.ts`.

## Demo booking

Select a showtime and quantity, then pick seats or request an adjacent group. Review the price breakdown, apply a coupon and choose a simulated payment outcome. A successful payment is required before the booking repository checks current browser inventory and creates the booking. Failed or pending payment can be retried. The resulting ticket can be downloaded as a PDF, displayed as a QR code, shared or added to a calendar. Browser storage persists bookings, profile settings, favourites, alerts and active drafts. Confirmed demo bookings occupy the selected seats, and eligible simulated cancellations release them.

The demo login accepts a display name and email or a preconfigured guest profile. Checkout takes a payment method and a simulated outcome without payment credentials. There is no account server or cross-device inventory.

## Admin and partner demo

- Open `/admin` to enter the browser-only admin demo. Manage demo movies, cinemas, showtimes and seat availability; review partner applications; resolve support tickets; and inspect booking, refund and sales summaries.
- Open `/partner/register` to submit a cinema for demo approval. Admin approval creates a local venue. Sign in with the contact email and open `/partner/dashboard` to add showtimes and inspect generated seat inventory.
- `/contact` creates a locally stored support ticket. `/profile` manages price alerts, referrals, demo loyalty points and vouchers.

These are functional simulations, not production access controls. Browser storage can be edited by its user, demo admin entry is not authentication, seat locks do not coordinate across devices, refunds are not sent to a payment provider, and notifications are only recorded as simulated events. Never use these routes to manage real customers, venues, bookings or payments.

## Integration boundary

The UI currently selects mock repositories. `src/services/api/contracts.ts` describes the domain boundaries and `src/services/api/live.ts` plus `src/services/api/client.ts` provide a typed HTTPS HTTP adapter for future server endpoints. The live adapter can be constructed with `VITE_DATA_PROVIDER=live` and `VITE_API_BASE_URL`, but the UI intentionally remains on mock repositories until an authenticated backend, server-side authorization, provider configuration, validation and production tests are available. Do not put secret keys in Vite environment variables.

## Connecting a backend

1. Add live adapters alongside the mock implementations under `src/services/repositories`. Keep domain types separate from API response types and map the responses in the adapters.
2. Add an asynchronous catalog and inventory loading layer before replacing the in-memory synchronous repository reads. Use the environment configuration in `.env.example` to select the registered adapter and supply its public API base URL. Keep API secrets on the server.
3. Let the backend validate live prices and atomically lock the submitted seats when it issues a temporary hold. Return the hold ID, server-authoritative totals and expiration. Show the expiration in the UI, release expired holds and revalidate selections before checkout.
4. Have the backend create an idempotent payment session against that hold. Use the provider's hosted payment flow or approved SDK and pass only the public session information to the frontend. Implement gateway verification and signed webhook processing on the server.
5. Confirm the booking only after verified payment and successful conversion of the hold into a reservation. Store bookings and inventory server-side. Use backend adapters for cancellation eligibility, refunds, booking notifications and ticket retrieval.

The hold and payment verification operations in `src/services/api/contracts.ts` describe the intended live boundary. The application ships with the mock provider, and the live provider requires its own adapter and server.
