# Project Khajiit — Current State & Real Estate Pivot Brief

*Date:* 2026-11-28  
*Purpose:* Handoff brief summarizing everything built so far in Project Khajiit, current technical gaps, and the strategic pivot to eliminate scope creep by focusing exclusively on Real Estate (Land, Plots, Houses, and Apartments) with dedicated, category-specific pages.

---

## 1. Why We Are Pivoting (Eliminating Scope Creep)

Project Khajiit started as a multi-category, high-trust classifieds platform for India covering **Properties**, **Mobiles**, and **Electronics** (with an additional proposal for **Plamo/Collectibles**). Trying to design a single unified feed, navigation, creation wizard, and backend for completely different asset classes at the same time has caused severe scope creep.

### New Direction
1. **Put Tech (`Mobiles`, `Electronics`) on Hold:** Pause all feature work on phones, laptops, cameras, appliances, and collectibles.
2. **Focus Exclusively on Real Estate:** Concentrate 100% on:
   - **Land & Plots**
   - **Houses & Apartments** (Sale & Rent)
3. **Kill the "All Categories" Mixed Feed:**
   - Remove the mixed homepage feed and `ALL CATEGORIES` mega-menu.
   - **Each category gets its own dedicated page and purpose-built UX.** When someone is looking for Land, they should never see Electronics, Mobiles, or unrelated listings.
4. **Design Category-Native Experiences:**
   - **Land / Plots** should have a **map-first landing page** (interactive map at the center of discovery—satellite/street views, mapped plot polygons, area/rate filters, etc.).
   - **Houses & Apartments** should have their own dedicated page(s) tailored to residential specs (BHK, Rent vs. Sale, furnishing, floor, parking, deposit, etc.).

---

## 2. Repository & Tech Stack Overview

Monorepo managed via npm workspaces (`khajiit/package.json`, workspace name `fairtrade`):

| Layer | Technology | Location |
| :--- | :--- | :--- |
| **Web Frontend** | React 19, Vite 8, TypeScript, TanStack Router, TanStack Query (installed), Tailwind CSS, Radix UI, Lucide Icons, Leaflet `1.9.4` | `apps/web/` |
| **API Backend** | Fastify 5, TypeScript (`tsx`), Prisma ORM v7 (`@prisma/adapter-pg`), `pg`, Firebase Admin SDK | `apps/api/` |
| **Database** | PostgreSQL 15 via Docker (`docker-compose.yml`, db: `fairtrade`) | `docker-compose.yml` |
| **Existing Docs** | Backend multi-category blueprint & Plamo expansion proposal | `docs/BACKEND_ARCHITECTURE.md`, `docs/MARKET_EXPANSION_PLAMO_COLLECTIBLES.md` |

---

## 3. Everything Built So Far

### 3.1. Frontend (`apps/web/`)

> **Important:** Currently, all frontend routes use **hardcoded mock data**. `@tanstack/react-query` is configured in `apps/web/src/main.tsx`, but no API calls (`fetch`) are wired up yet.

#### Layout & Global Navigation
- `apps/web/src/routes/__root.tsx`: Sticky header wrapper containing `Header` and `CategoryNav`.
- `apps/web/src/components/Header.tsx`: Brand header (`Khajiit (WIP)`), location selector dropdown (`India`, `Vytila`, `Kochi`, `Kerala`), search bar (UI only), dark mode toggle, `Sell item` CTA (`/sell`), and `/profile` avatar link.
- `apps/web/src/components/CategoryNav.tsx`: Contains the **`ALL CATEGORIES`** hover mega-menu (Properties, Mobiles, Electronics) and static quick-link buttons (`Properties`, `Houses & Apartments`, `Lands & Plots`, `Mobiles`, `Tablets`, `Electronics`, `Laptops`, `Cameras`). *(Needs to be replaced with clean category-specific navigation without "All Categories" or tech links.)*

#### Discovery / Landing Page (`apps/web/src/routes/index.tsx`)
- Mixed `MOCK_LISTINGS` feed containing Properties (2 plots, 1 apartment for sale, 1 flat for rent), Mobiles, Electronics, and WTB (`REQUESTING`) listings.
- Hero banner with 3 category cards (`Properties`, `Mobiles`, `Electronics`) and filter chips (`All Items`, `Great Deals Only`, `Properties`, `Mobiles`, `Electronics`, `Looking For (WTB)`).
- *(To be replaced/refactored so categories are separate pages with tailored layouts—especially a map-first landing page for Land.)*

#### Listing Cards & Shared Display Components
- `apps/web/src/components/ListingCard.tsx`: Card UI with aspect-4/3 image, `FEATURED` / `LOOKING FOR` / `ValuationBadge`, Indian price formatting, `rateSubtext` (e.g., `₹5,208 / sq.ft`, `₹8.5L / Cent`, `₹38,000 / mo`), `microSpecs`, relative time, location, and exchange/registration method.
- `apps/web/src/components/ValuationBadge.tsx`: Renders `Great Deal` (emerald), `Fair Price` (amber), `Overpriced` (red), or nothing for `pending`.
- `apps/web/src/hooks/usePreferences.ts`: `formatIndianPrice(amount, isProperty)` converts property prices into `₹X Cr` / `₹X Lakh` and non-property prices into `en-IN` INR currency format.

#### Listing Detail Page (`apps/web/src/routes/listing/$listingId.tsx`)
- Currently mocks 3 hard-coded templates based on `listingId` (`plot-1`/`plot-2` → Plot item; `8` → WTB PS4 request; anything else → Sony a7 III camera).
- Implemented UI sections:
  - Image gallery carousel & tags
  - Price + Market Estimate comparison + `ValuationBadge`
  - Category specs grid (for Plots: Plot Area, Price/Sq.Ft., Title/Khata, Facing, Dimensions, Road Width, Boundary Wall, Bank Approvals)
  - Verification & Documents checklist (e.g., Registered Title Deed & EC, Demarcated Boundary Stones, 30-year EC check)
  - Split `PurchaseOption` selector (e.g., Outright Land Purchase vs. Plot + Construction Package)
  - Transparent public top offers feed + Make Offer UI
  - Seller / Business trust card (GST verified, phone verified, response time, deal count)
  - Embedded `ListingLocationMap`

#### Map Components (Leaflet) — **Key Reusable Assets for Land & Properties**
- `apps/web/src/components/ListingLocationMap.tsx`:
  - **Plot mode (`isPlot=true`):** Defaults to Esri World Imagery satellite tiles, renders the exact blue plot boundary polygon + corner vertex markers, auto-fits bounds, and provides a `Street Map` / `Satellite View` toggle.
  - **Approximate mode (`isPlot=false`):** Uses CARTO Voyager street tiles and draws a dashed privacy radius circle (`radiusMeters`).
- `apps/web/src/components/sell/PropertyPolygonMap.tsx`:
  - Interactive **Plot Boundary Polygon Drawer** built with Leaflet:
    - `Start Drawing` / `Finish Polygon`, `Undo`, `Reset`, `Fit Boundary`
    - `Satellite View` / `Street View` toggle (Esri World Imagery vs. CARTO Voyager)
    - Live **geodesic spherical polygon area calculation** (`calculateGeodesicArea`) displaying **Sq. Ft.**, **Cents**, and **Acres** in a live HUD badge
    - Outputs `[lat, lng][]` polygon coordinates and `areaSqFt`
- `apps/web/src/components/sell/ApproximateLocationMap.tsx`:
  - Draggable pin + 1 km privacy circle (built for consumer goods / approximate location).

#### Create Listing Wizard (`apps/web/src/routes/sell.tsx` & `apps/web/src/types/listing-form.ts`)
- 5-step wizard: `Category` → `Details` → `Photos` → `Location` → `Review`.
- Supports `OFFERING` vs. `REQUESTING` (Looking For / WTB).
- Real Estate data model already defined in `PropertyDetails` (`apps/web/src/types/listing-form.ts`):
  - **Houses & Apartments:** `priceType` (`sale` | `rent`), `securityDeposit`, `carpetArea`, `builtUpArea`, `bhk` (`1`–`4+`), `bathrooms`, `furnishing`, `floorNo`, `totalFloors`, `carParking`
  - **Lands & Plots:** `plotArea`, `plotUnit` (`Sq. Ft.` | `Cent` | `Acre` | `Sq. Yard`), `lengthBreadth`, `facing` (8 compass directions), `boundaryWall`, `roadWidth`, `polygonCoordinates`, `polygonAreaSqFt`
  - **Shops & Offices / PG & Guest Houses:** `washrooms`, `pantry`, `roomSharing`, `preferredTenants`, `foodIncluded`
- Location step renders `PropertyPolygonMap` when `category === 'properties'` and `ApproximateLocationMap` otherwise.
- Tech-specific components (`apps/web/src/components/sell/MobileModelSelector.tsx`, `PurchaseOptionsBuilder.tsx`, `MobileDetails`, `ElectronicsDetails`) are built and can be left dormant/parked.

#### Profile / Storefront (`apps/web/src/routes/profile.tsx`)
- Mock profile page supporting Individual Seller vs. Business Storefront view, trust badges, active listings, sold history, favorites, and settings. *(Currently uses tech mock listings.)*

#### Firebase Client (`apps/web/src/firebase.ts`)
- Initializes Firebase Auth and Storage from `VITE_FIREBASE_*` env vars (`.env.example` exists; auth/upload flows not yet connected in UI).

---

### 3.2. Backend & Database (`apps/api/`)

#### Fastify Server (`apps/api/src/index.ts`)
- Fastify v5 + `@fastify/cors` listening on port `3001`.
- Connects to PostgreSQL via `pg.Pool` + `@prisma/adapter-pg` (`DATABASE_URL`).
- **Currently implemented routes (only 2):**
  - `GET /api/health` → returns `{ status, message, timestamp, postgresConnected }`
  - `GET /api/catalog/devices` → returns a hardcoded array of 4 mobile phones (`iPhone 15 Pro`, `iPhone 14`, `Galaxy S24 Ultra`, `OnePlus 12`)

#### Domain Services (Written as standalone modules, **not yet wired to any API routes**)
- `apps/api/src/middleware/auth.ts` + `apps/api/src/firebase.ts`: Firebase ID token verification middleware (`verifyToken`).
- `apps/api/src/services/geo.ts`: `generateMaskedCoordinates` (400m–1500m annulus obfuscation) and `sanitizeListingLocation` (returns exact coordinates for `PROPERTIES`, strips exact coordinates for other categories).
- `apps/api/src/services/valuation.ts`: Deterministic cold-start & empirical P25/P75 valuation helpers (originally written for mobile/electronics depreciation; real estate will instead want `₹/sq.ft` / locality / cent benchmarks).
- `apps/api/src/services/scamScanner.ts`: Regex scam detector (`scanMessageForScams`) for UPI QR scams, advance fee scams, impersonation, and premature off-platform phone sharing.
- `apps/api/src/services/offerValidator.ts`: `validateOfferThreshold` enforcing a 50% minimum offer floor against base price or selected `PurchaseOption`.

#### Prisma Schema & Database State (`apps/api/prisma/`)
- `apps/api/prisma/schema.prisma` defines the full multi-category schema:
  - `User`, `StoreProfile`, `Listing`, `ListingImage`, `PurchaseOption`
  - `PropertyMetadata` (including `boundaryPolygon` Json, `boundaryGeom` PostGIS `geometry(Polygon, 4326)`, `mappedAreaSqFt`, and `locationPoint` `geography(Point, 4326)` on `Listing`)
  - `MobileMetadata`, `ElectronicsMetadata`, `DeviceCatalog` *(tech—can be parked)*
  - `Offer`, `Review`, `Favorite`, `Conversation`, `Message`
- **Database Migration Mismatch (Important):**
  - The 3 existing SQL migrations in `apps/api/prisma/migrations/` (`20260816191422_init`, `20260920180049_add_location_exchange`, `20260920181814_add_tags`) only create legacy `User`, `Listing`, and `Category` tables. They do **not** match the current `schema.prisma` (no `PropertyMetadata`, no `PostGIS` extension, no `Offer`/`Conversation`, etc.).
  - `docker-compose.yml` uses `image: postgres:15` (vanilla Postgres without PostGIS installed). To use PostGIS `geometry`/`geography` columns in `schema.prisma`, `docker-compose.yml` must switch to a PostGIS image (e.g. `postgis/postgis:15-3.4` or `16-3.4`) and run a fresh migration.

---

## 4. Target Product Architecture (Where We Want to Take This)

### 4.1. Core Product Principles Going Forward
1. **Strict Vertical Separation (No "All Categories" Mix):**
   - Each real estate vertical gets its own dedicated route, landing layout, filter bar, card design, and creation flow.
   - No shared generic homepage dumping land, apartments, and unrelated items together.
2. **Real Estate First (Tech Pending):**
   - **Active Scope:**
     - **Land & Plots** (primary flagship experience)
     - **Houses & Apartments** (Sale & Rent — either two dedicated pages or cleanly segmented Sale vs. Rent)
   - **Deferred / Pending Scope (do not build UI or backend endpoints for now):**
     - Mobiles & Tablets
     - Electronics & Appliances
     - Plamo / Collectibles
     - (Decide during planning whether Commercial `Shops & Offices` and `PG & Guest Houses` are also deferred until Land + Houses/Apartments ship cleanly.)
3. **Map-First Landing Experience for Land:**
   - The Land & Plots landing page should lead with an **interactive map** (split view or full-bleed map + synchronized listing drawer/panel):
     - Satellite / Street layer toggle (plots look dramatically better and more verifiable on satellite imagery)
     - Plot polygons / clustered markers rendered directly on the map with price pills (`₹85L`, `₹1.25 Cr`)
     - Hover/click synchronization between map pins/polygons and listing summary cards
     - Land-specific filters: Area (`Sq. Ft.` / `Cent` / `Acre`), Price & Rate (`₹/sq.ft` or `₹/Cent`), Facing, Road Width, Boundary Wall, Title/Approval status (`A-Khata`, `Clear Title`, etc.), Direct Owner vs. Developer, and Bounding-Box / Radius spatial search
4. **Dedicated Page(s) for Houses & Apartments:**
   - Designed around residential buyer/renter decisions rather than generic classifieds:
     - Clear separation or dedicated views for **Buy (Houses & Apartments)** and **Rent (Houses & Apartments)** (or dedicated `/houses` & `/apartments` / `/rent` routes)
     - Residential filters: BHK (`1`, `2`, `3`, `4+`), Furnishing, Carpet/Built-up Area, Floor, Parking, Security Deposit (for rent), Direct Owner / Zero Brokerage indicator
     - Map toggle or locality view appropriate to residential properties
5. **Preserve Khajiit's High-Trust Differentiators:**
   - Verified Direct Owners / Developers (curbing phantom/broker bait-and-switch listings)
   - Document & Title readiness checklist (Khata, EC, Tax Receipts, Bank Loan pre-approvals)
   - Exact polygon boundary mapping on Land listings (`PropertyPolygonMap` + `ListingLocationMap`)
   - Transparent pricing (`₹/sq.ft`, `₹/Cent`) and transparent offers/chat with anti-scam protections

---

## 5. Key Questions for the Next Planning Agent to Resolve

When turning this brief into an actionable implementation plan, please define:

1. **Route & Information Architecture:**
   - What happens at `/`? (e.g., Does `/` redirect to `/land`, serve a focused Real Estate entry choosing between `Land & Plots` and `Houses & Apartments`, or land directly on the Land map with top-level tabs to switch cleanly to Houses & Apartments?)
   - Exact URL structure (e.g., `/land`, `/houses` or `/apartments` or `/homes/buy` & `/homes/rent`, `/listing/$listingId`, `/sell/land`, `/sell/home`).
2. **Scope Boundary for Phase 1:**
   - Confirm deferring `Commercial (Shops & Offices)` and `PG & Guest Houses` alongside Tech, so Phase 1 ships **Land & Plots** + **Houses & Apartments** cleanly end-to-end.
3. **Handling Existing Tech Code:**
   - Keep `MobileMetadata`/`ElectronicsMetadata` and `sell.tsx` tech components parked/unused without exposing them in navigation/routes, or remove/archive them from `apps/web` routes so the UI stays distraction-free?
4. **Land Map-First UX & Data Flow:**
   - Design of the Land landing page (split map + list vs. full-screen map + drawer, bounding-box PostGIS queries `ST_Within` / `ST_DWithin`, polygon rendering on zoom).
5. **Backend & Database Execution Plan:**
   - Upgrade `docker-compose.yml` to `postgis/postgis`, align `schema.prisma` and create a clean baseline migration for Real Estate (`User`, `StoreProfile`, `Listing`, `ListingImage`, `PropertyMetadata`, `PurchaseOption`, `Offer`, `Favorite`, `Conversation`, `Message`).
   - Build real Fastify REST endpoints for property listings (`GET /api/listings` with category + spatial/attribute filters, `GET /api/listings/:id`, `POST /api/listings` saving PostGIS `locationPoint` and `boundaryGeom`, `POST /api/listings/:id/offers`) and wire `apps/web` to them via TanStack Query.
