# SwiftParcel – Complete Examination Implementation Plan

**Course:** ITUE301: Advanced Web Development Frameworks (CHARUSAT)  
**Set:** Set A – SwiftParcel Courier Booking & Tracking System  
**Repository:** `https://github.com/HetGangani/itue301-exam-d25it125-c2.git`  
**Mandatory Stack:** React.js (Vite), React Router DOM, React Context API, Fetch API, Node.js, Express.js, JWT (`jsonwebtoken`), `bcrypt`, `node-cache`, Node.js `EventEmitter`, MongoDB, Mongoose.

---

## A. Complete Requirement Breakdown (Tasks 1–5)

### Task 1: React Component Architecture, Routing, and State (4 Marks)
* **Components & Pages**:
  * Pages (`src/pages/`): `LoginPage`, `BookParcelPage`, `MyParcelsPage`, `AgentPanel`.
  * Reusable components (`src/components/`): `ParcelCard`, `NavBar`, `ProtectedRoute`.
  * Context (`src/context/`): `AuthContext` holding `{ customer, token, role }`, `login()`, and `logout()`.
* **Routing (`react-router-dom`)**:
  * `/` → `LoginPage` (Public)
  * `/book` → `BookParcelPage` (Protected: requires `token`, else redirect to `/`)
  * `/my-parcels` → `MyParcelsPage` (Protected: requires `token`, else redirect to `/`)
  * `/agent` → `AgentPanel` (Lazy-loaded via `React.lazy` + `Suspense`, requires `token` and `role === 'agent'`)
  * `NavBar` must use `<Link>` for client-side navigation without full-page reloads.
* **`ParcelCard` (Strictly Presentational)**:
  * Props: `trackingId`, `destinationCity`, `weightKg`, `serviceType`, `status`, `charge`, `onCancel`.
  * Renders all 6 values; never calls the API directly.
  * Status pill badge via colour-map object: `booked` → blue, `in-transit` → orange, `out-for-delivery` → purple, `delivered` → green, `cancelled` → grey.
  * Displays `"EXPRESS"` badge only when `serviceType === 'express'`.
  * Displays `"Cancel"` button only when `status === 'booked'`, invoking `onCancel(trackingId)` on click.
* **`BookParcelPage` Controlled Form & Derived Estimate**:
  * Controlled `useState` inputs: `originHubId`, `destinationCity`, `weightKg`, `serviceType` (`standard` | `express`).
  * Live `"Estimated charge: ₹__"` derived during render (not stored in separate `useState`):
    * Base: `50 + 20 * weightKg`
    * Express: `Math.round(base * 1.5)` (Example: 2 kg express = `(50 + 40) * 1.5 = ₹135`)

### Task 2: API Consumption, Lazy Loading, and Measured Performance (4 Marks)
* **Environment Variable**: `VITE_API_URL` (e.g., `http://localhost:5000`) in `frontend/.env`.
* **`MyParcelsPage`**:
  * Fetch `GET /api/v1/parcels/my` inside `useEffect()` with `Authorization: Bearer <token>`.
  * States: `parcels`, `loading`, `error`, plus `statusFilter`. Reset `loading` in `finally`.
  * Show loading indicator during fetch; show exact error text `"Unable to load your parcels. Please try again."` on failure.
  * On HTTP `401`, call `logout()` and redirect to `/`.
  * Client-side status filter dropdown (`All`, `booked`, `in-transit`, `out-for-delivery`, `delivered`, `cancelled`) via `.filter()` at render time (zero extra API calls).
  * Wire `onCancel(trackingId)` to look up the parcel's `_id` from `parcels` state, call `PATCH /api/v1/parcels/:id/cancel`, and update only that parcel in `parcels` state from the API response (no full re-fetch).
* **`BookParcelPage` Integration**:
  * Fetch hubs from `GET /api/v1/hubs` to populate the origin hub selector.
  * Submit via `POST /api/v1/parcels` and display the server-returned `trackingId`.
* **Lazy Loading & Evidence**:
  * Load `AgentPanel` using `React.lazy()` + `<Suspense fallback={<p>Loading agent tools...</p>}>`.
  * Redirect non-`agent` users attempting `/agent` to `/my-parcels`.
  * Run `npm run build` **before** and **after** adding `React.lazy`, record main JS bundle sizes in a 2-row `README.md` table, screenshot the separate `AgentPanel` build chunk, and screenshot DevTools Network (`Slow 3G`) showing `AgentPanel` downloads only when `/agent` is opened.

### Task 3: Express REST API, Middleware Pipeline, and JWT Authentication (4 Marks)
* **8 Required Endpoints** (base `/api/v1`):
  1. `POST /api/v1/auth/register` (Public): bcrypt hash, always force `role: 'customer'`, omit password hash.
  2. `POST /api/v1/auth/login` (Public): verify bcrypt password, sign JWT `{ id, role }` with `1h` expiry, omit password hash.
  3. `GET /api/v1/hubs` (Public): list hubs (cached in Task 5).
  4. `PATCH /api/v1/hubs/:id` (Agent): toggle `isOperational` (invalidates cache in Task 5).
  5. `POST /api/v1/parcels` (Customer): create parcel (`authGuard` → `authorize('customer')` → `validateParcel`).
  6. `GET /api/v1/parcels/my` (Customer): list logged-in customer's parcels.
  7. `PATCH /api/v1/parcels/:id/cancel` (Owner only): cancel own parcel (`403` if `parcel.customerId !== req.user.id`).
  8. `PATCH /api/v1/parcels/:id/status` (Agent): advance parcel status.
* **4 Separate Middleware Files (`backend/middleware/`)**:
  * `requestLogger.js`: global middleware using `res.on('finish')` to log `[METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]`.
  * `authGuard.js`: parses `Authorization: Bearer <token>`, verifies JWT, attaches `req.user = { id, role }`, returns `401` if missing/invalid/expired.
  * `authorize.js`: `authorize(...roles)` returning `403` if `req.user.role` is not permitted.
  * `validateParcel.js`: validates `destinationCity` (non-empty), `weightKg` (numeric), `serviceType` (`standard` | `express`), returning `400` before any DB call.
* **Pipeline Order & Error Handling**:
  * `CORS headers` → `requestLogger` → `express.json()` → `/api/v1` routers → `404` handler → global error handler (`{ success: false, message }`, no stack trace).
  * Document Richardson Maturity Model **Level 2** in 2 lines inside `README.md`.
  * Backend runnable via `node server.js` and `npm start`.

### Task 4: MongoDB + Mongoose Schema Design, Validation, and Business Rules (4 Marks)
* **3 Collections (`{ timestamps: true }`)**:
  * `Customer`: `name` (required), `email` (required, unique, lowercase), `password` (required, `select: false`), `phone` (String), `role` (enum `customer | agent | admin`, default `customer`).
  * `Hub`: `name` (required), `city` (required), `pincode` (required, regex `/^\d{6}$/`), `isOperational` (Boolean, default `true`).
  * `Parcel`: `trackingId` (required, unique), `customerId` (ref `Customer`, required), `originHubId` (ref `Hub`, required), `destinationCity` (required), `weightKg` (required, `min: 0.1`, `max: 30`), `serviceType` (enum `standard | express`, default `standard`), `charge` (`min: 0`), `status` (enum `booked | in-transit | out-for-delivery | delivered | cancelled`, default `booked`).
* **Index & Seeding**:
  * Compound index on `Parcel`: `{ customerId: 1, createdAt: -1 }`.
  * Seed at least 3 hubs (at least 1 with `isOperational: false`) + 1 `agent` user directly in MongoDB via seed script/Compass.
* **Business Rules & Error Mapping**:
  * `POST /api/v1/parcels`: verify origin hub exists and `isOperational === true` (else `400`); compute `charge` on server ignoring client input; generate unique `trackingId` (`SP` + timestamp + random digits); return `201`.
  * `PATCH /api/v1/parcels/:id/cancel`: allow only when `status === 'booked'` (else `400`).
  * `PATCH /api/v1/parcels/:id/status`: enforce strict forward order `['booked', 'in-transit', 'out-for-delivery', 'delivered']` (`nextIndex === currentIndex + 1`, else `400`).
  * `GET /api/v1/parcels/my`: filter `{ customerId: req.user.id }`, `.sort({ createdAt: -1 })`, `.populate('originHubId', 'name city')`.
  * Map Mongoose `ValidationError` → `400` (field messages), duplicate key `11000` → `409`, `CastError` → `400`.

### Task 5: Caching, Event-Driven Processing, and Scaling Analysis (4 Marks)
* **Part A — Caching (`node-cache`)**:
  * Cache `GET /api/v1/hubs` for 60s under key `'hubs:all'`.
  * Set header `X-Cache: MISS` (DB query) or `X-Cache: HIT` (cached response).
  * Invalidate via `cache.del('hubs:all')` inside `PATCH /api/v1/hubs/:id`.
* **Part B — Response-Time Evidence**:
  * Measure 3 `MISS` and 3 `HIT` timings in Postman for `GET /api/v1/hubs`, compute averages in `README.md`, and write 1 comparative sentence.
* **Part C — EventEmitter Background Notification**:
  * `events/parcelEvents.js`: class extending `EventEmitter`, exports singleton instance.
  * `POST /api/v1/parcels` emits `'parcel-booked'` with `{ trackingId, destinationCity, email }` after DB save and returns `201` immediately without awaiting listener.
  * `listeners/notificationListener.js`: simulates 2s SMS delay (`await new Promise(...)`), logs `[NOTIFY] start` and `[NOTIFY] done` with timestamps, catches/logs errors safely without crashing the process; registered once in `server.js`.
* **Part D — Scaling Analysis**:
  * 3–5 line explanation in `README.md` on why `node-cache` and in-process `EventEmitter` break across 3 load-balanced instances, recommending Redis (distributed cache) + a message broker/queue (e.g., RabbitMQ/BullMQ) for stateless design.

---

## B. Dependency Matrix

| Task | Depends On | Reason |
| :--- | :--- | :--- |
| **Task 4 (Schemas & Rules)** | MongoDB running, `.env` | Models (`Customer`, `Hub`, `Parcel`) and seed data are required by Task 3 controllers. |
| **Task 3 (REST API & Auth)** | Task 4 | Auth, hub, and parcel controllers execute Mongoose queries and map Mongoose errors. |
| **Task 5 (Cache & Events)** | Task 3, Task 4 | Hooks directly into `GET /hubs`, `PATCH /hubs/:id`, and `POST /parcels` controllers and `server.js`. |
| **Task 1 (React UI & Routing)** | Standalone (initially) | Pages, `AuthContext`, `ParcelCard`, `NavBar`, and `ProtectedRoute` can be built and routed independently. |
| **Task 2 (API & Lazy Loading)** | Task 1 + Task 3 + Task 4 | Connects Task 1 pages to live `/api/v1` endpoints, measures pre/post `React.lazy` builds, and verifies Network tab. |
| **Evidence, README & PDF** | Tasks 1–5 complete | Requires real Postman timings, console logs, Compass view, and bundle sizes. |

---

## C. Recommended Implementation Sequence

1. **Bootstrap & Config**: Verify root `.gitignore`, create root `.env.example`, `backend/.env` (untracked), `frontend/.env` (untracked), `backend/package.json`, and install `express`, `mongoose`, `jsonwebtoken`, `bcrypt`, `node-cache`, `dotenv` (backend) and `react-router-dom` (frontend).
2. **Task 4 Foundation (DB + Models + Seed)**: Build `backend/config/db.js`, `Customer.js`, `Hub.js`, `Parcel.js`, charge helper (`backend/utils/charge.js`), and `backend/seed/seedData.js` (3+ hubs with 1 non-operational + 1 `agent` account). Run seed and verify in MongoDB Compass.
3. **Task 3 Core (Middleware + Auth + Routes)**: Implement the 4 middleware files, error/404 handlers, `authController`, `hubController`, `parcelController`, route files, and `server.js`. Verify all 8 endpoints in Postman/Thunder Client.
4. **Task 5 Backend Enhancements**: Add `backend/config/cache.js`, wire `X-Cache` + invalidation in `hubController`, create `events/parcelEvents.js` & `listeners/notificationListener.js`, register listener in `server.js`, and verify `[NOTIFY]` async ordering + `MISS`/`HIT` timings.
5. **Task 1 Frontend Architecture (Static Import First)**: Build `AuthContext`, `services/api.js`, `NavBar`, `ProtectedRoute`, `ParcelCard`, `LoginPage`, `BookParcelPage`, `MyParcelsPage`, `AgentPanel` (initially statically imported in `App.jsx` so you can capture the **before lazy-loading** `npm run build` measurement).
6. **Task 2 Integration & Lazy Loading**:
   * Run `npm run build` (record "before" main bundle size).
   * Convert `AgentPanel` to `React.lazy` + `Suspense`, wire live `fetch` calls (`VITE_API_URL`) across `LoginPage`, `BookParcelPage`, and `MyParcelsPage` (401 handling, client-side filter, single-item cancel state update).
   * Run `npm run build` again (record "after" main bundle size + `AgentPanel` chunk screenshot).
7. **Verification, Evidence Collection & Submission**: Capture all 8 required screenshots, fill `README.md` with real measured tables, compile `D25IT125_SetA_Report.pdf`, push final Git commit, and verify clean `.env` exclusion.

---

## D. Complete Frontend and Backend Folder Structure

*Adjustment note from template*: Adding `backend/utils/charge.js` (to avoid duplicating the charge formula across controllers/validation), `backend/config/cache.js` (shared `node-cache` singleton), `frontend/src/utils/charge.js` (pure render helper), and `frontend/.env.example` (alongside root `.env.example`) keeps modules clean and avoids circular imports.

```text
SwiftParcel/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── NavBar.jsx
│   │   │   ├── ParcelCard.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx
│   │   │   ├── BookParcelPage.jsx
│   │   │   ├── MyParcelsPage.jsx
│   │   │   └── AgentPanel.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── utils/
│   │   │   └── charge.js
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env                  (untracked: VITE_API_URL)
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── config/
│   │   ├── db.js
│   │   └── cache.js
│   ├── models/
│   │   ├── Customer.js
│   │   ├── Hub.js
│   │   └── Parcel.js
│   ├── middleware/
│   │   ├── requestLogger.js
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── validateParcel.js
│   │   └── errorHandler.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── hubController.js
│   │   └── parcelController.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── hubRoutes.js
│   │   └── parcelRoutes.js
│   ├── events/
│   │   └── parcelEvents.js
│   ├── listeners/
│   │   └── notificationListener.js
│   ├── seed/
│   │   └── seedData.js
│   ├── utils/
│   │   └── charge.js
│   ├── .env                  (untracked: MONGO_URI, JWT_SECRET, PORT)
│   ├── server.js
│   └── package.json
│
├── .env.example
├── .gitignore
└── README.md
```

---

## E. Database Schema Relationship Diagram

```mermaid
erDiagram
    CUSTOMER {
        ObjectId _id PK
        string name
        string email UK
        string password
        string phone
        string role
        date createdAt
        date updatedAt
    }
    HUB {
        ObjectId _id PK
        string name
        string city
        string pincode
        boolean isOperational
        date createdAt
        date updatedAt
    }
    PARCEL {
        ObjectId _id PK
        string trackingId UK
        ObjectId customerId FK
        ObjectId originHubId FK
        string destinationCity
        number weightKg
        string serviceType
        number charge
        string status
        date createdAt
        date updatedAt
    }
    CUSTOMER ||--o{ PARCEL : "books"
    HUB ||--o{ PARCEL : "originates from"
```

---

## F. API Architecture and Endpoint Flow Diagram

```mermaid
flowchart LR
    Client["React Frontend / Postman"] --> CORS["CORS Headers"]
    CORS --> Logger["requestLogger (res.on finish)"]
    Logger --> Json["express.json()"]
    Json --> AuthR["/api/v1/auth"]
    Json --> HubR["/api/v1/hubs"]
    Json --> ParcelR["/api/v1/parcels"]
    Json --> NotFound["404 Unknown Route Handler"]
    AuthR --> Err["Global Error Handler"]
    HubR --> Err
    ParcelR --> Err
    NotFound --> Err
```

---

## G. Authentication and Authorization Workflow

```mermaid
sequenceDiagram
    participant U as User / React UI
    participant AC as AuthContext
    participant AG as authGuard
    participant AZ as authorize(role)
    participant DB as MongoDB

    U->>AC: Submit login credentials
    AC->>DB: POST /api/v1/auth/login
    DB-->>AC: 200 { token, customer, role }
    AC-->>U: Store { customer, token, role }, redirect by role
    U->>AG: Request protected endpoint (Bearer token)
    alt Missing, invalid, or expired token
        AG-->>U: 401 Unauthorized -> AuthContext.logout() -> /
    else Valid token
        AG->>AZ: Attach req.user = { id, role }
        alt Role not allowed
            AZ-->>U: 403 Forbidden
        else Role allowed
            AZ-->>U: Proceed to controller
        end
    end
```

---

## H. Parcel Booking and Status Update Workflow

```mermaid
flowchart TD
    B1["POST /api/v1/parcels"] --> B2["authGuard -> authorize('customer') -> validateParcel"]
    B2 --> B3{"Hub exists & isOperational?"}
    B3 -- "No" --> B4["400 Bad Request"]
    B3 -- "Yes" --> B5["Compute server charge & SP trackingId"]
    B5 --> B6["Save Parcel & emit 'parcel-booked'"]
    B6 --> B7["Return 201 Created"]

    S1["PATCH /api/v1/parcels/:id/status"] --> S2["authGuard -> authorize('agent')"]
    S2 --> S3{"nextIndex === currentIndex + 1?"}
    S3 -- "No" --> S4["400 Invalid transition"]
    S3 -- "Yes" --> S5["Update status & return 200"]
```

---

## I. Caching and EventEmitter Workflow

```mermaid
sequenceDiagram
    participant C as Client
    participant API as Express Controller
    participant Cache as node-cache (hubs:all)
    participant DB as MongoDB
    participant Bus as parcelEvents (EventEmitter)
    participant Lis as notificationListener

    C->>API: GET /api/v1/hubs
    API->>Cache: get("hubs:all")
    alt Cache MISS
        API->>DB: Hub.find()
        API->>Cache: set("hubs:all", hubs, 60)
        API-->>C: 200 + X-Cache: MISS
    else Cache HIT
        API-->>C: 200 + X-Cache: HIT
    end

    C->>API: PATCH /api/v1/hubs/:id (Agent)
    API->>DB: Toggle isOperational
    API->>Cache: del("hubs:all")
    API-->>C: 200 Updated Hub

    C->>API: POST /api/v1/parcels
    API->>DB: Parcel.create(...)
    API->>Bus: emit("parcel-booked", payload)
    API-->>C: 201 Created (Immediate)
    Bus--)Lis: Async 2s simulated SMS ([NOTIFY] start -> [NOTIFY] done)
```

---

## J. Environment and Dependency Installation Checklist

* **System Prerequisites (Verified)**:
  * Node.js `v26.13.0` & npm `11.20.0` (installed)
  * MongoDB Windows Service (`MongoDB` Running)
  * MongoDB Compass & Postman/Thunder Client
* **Frontend Dependencies** (inside `frontend/`):
  * `npm install react-router-dom` (Fetch API used natively; no extra HTTP library needed)
* **Backend Dependencies** (inside `backend/`):
  * `npm init -y`
  * `npm install express mongoose jsonwebtoken bcrypt node-cache dotenv`
* **Environment Files**:
  * Commit `.env.example` (`MONGO_URI=`, `JWT_SECRET=`, `PORT=`, `VITE_API_URL=`).
  * Create untracked `backend/.env` and `frontend/.env` locally (verify via `git status` that neither `.env` file appears).

---

## K. Task-Wise Testing Checklist

| Task | Test Scenario | Expected Result |
| :--- | :--- | :--- |
| **T1** | Open `/book` or `/my-parcels` without token | Redirected to `/` (`LoginPage`). |
| **T1** | Enter `2` kg + `express` in `BookParcelPage` | Live preview shows `"Estimated charge: ₹135"` without page reload. |
| **T1** | Render `ParcelCard` for `booked` vs `delivered` | Blue badge + `Cancel` button for `booked`; green badge + no `Cancel` button for `delivered`. |
| **T2** | Load `/my-parcels` with backend off / token invalid | Shows `"Unable to load your parcels. Please try again."`; on `401`, logs out and redirects to `/`. |
| **T2** | Change status filter dropdown on `/my-parcels` | Filters displayed cards immediately; Network tab shows **0** new requests. |
| **T2** | Click `Cancel` on a booked parcel | `PATCH /cancel` updates that card to `cancelled` (grey badge) without refetching list. |
| **T2** | Navigate `/` → `/my-parcels` → `/agent` (as agent) on Slow 3G | `AgentPanel` chunk downloads only on `/agent`; non-agent redirects to `/my-parcels`. |
| **T3** | `POST /auth/register` passing `"role": "agent"` | Saved customer has `"role": "customer"`, password excluded from response. |
| **T3** | Access `/parcels/my` with expired/missing JWT or customer hitting `/hubs/:id` | `401` for auth failure; `403` for role violation; clean `{ success: false, message }`. |
| **T4** | `POST /parcels` with inactive hub or client `charge: 1` | Inactive hub → `400`; active hub → `201` with server-computed charge & `SP...` `trackingId`. |
| **T4** | `PATCH /parcels/:id/status` skipping `booked` → `delivered` | Rejected with `400`. |
| **T4** | Duplicate email registration or bad ObjectId | Mapped to `409` (`11000`) and `400` (`CastError`). |
| **T5** | `GET /hubs` → `GET /hubs` → `PATCH /hubs/:id` → `GET /hubs` | `X-Cache` sequence: `MISS` → `HIT` → `MISS` (with updated `isOperational`). |
| **T5** | `POST /parcels` console output | `requestLogger` logs `POST /api/v1/parcels 201 ... ms` **before** `[NOTIFY] done`. |

---

## L. Postman Testing Plan

1. **Auth Flow**: `POST /api/v1/auth/register` (201) → repeat same email (409) → `POST /api/v1/auth/login` as customer (200, save JWT) & as seeded agent (200, save agent JWT).
2. **Hubs & Caching**: `GET /api/v1/hubs` x4 (record 3 cold/invalidated `MISS` times and 3 warm `HIT` times) → `PATCH /api/v1/hubs/:id` with agent JWT (200) → `GET /api/v1/hubs` (`MISS`, updated boolean).
3. **Parcel Booking & Validation**:
   * `POST /api/v1/parcels` valid active hub (201, save `_id`).
   * `POST /api/v1/parcels` with non-operational hub / `weightKg: 35` / bad ObjectId (400).
4. **Ownership & Lifecycle**:
   * `GET /api/v1/parcels/my` (200, populated `originHubId`).
   * `PATCH /api/v1/parcels/:id/cancel` as second customer (403) → as owner on `booked` (200) → repeat cancel (400).
   * `PATCH /api/v1/parcels/:id/status` as agent: `booked` → `in-transit` (200) → `delivered` skip (400) → `out-for-delivery` (200) → `delivered` (200).

---

## M. Screenshot and PDF Evidence Checklist (`D25IT125_SetA_Report.pdf`)

1. **MyParcelsPage**: Rendered `ParcelCard` items with coloured status badges and client-side status filter dropdown.
2. **Postman 201**: `POST /api/v1/parcels` returning `201` with server-computed `charge` and `trackingId`.
3. **Postman 400/409**: Error response from Task 4 (e.g., `409` duplicate email or `400` ValidationError / non-operational hub).
4. **Vite Build Output**: Terminal showing `npm run build` output with a separate `AgentPanel` JS chunk.
5. **DevTools Network (Slow 3G)**: Network tab demonstrating `AgentPanel` chunk downloaded only when `/agent` is opened.
6. **Postman Cache Headers**: Side-by-side/sequential captures showing `X-Cache: MISS` and `X-Cache: HIT`.
7. **Server Console Logs**: Terminal showing `POST /api/v1/parcels 201 ... ms` logged before `[NOTIFY] done`.
8. **MongoDB Compass**: `parcels` collection document showing saved `trackingId`, `customerId`, `originHubId`, `charge`, and timestamps.

---

## N. README Preparation Checklist

* Project title & overview (SwiftParcel problem/solution).
* Mandatory technology stack & directory structure.
* Step-by-step setup for MongoDB (Community Server + Compass), Backend (`npm start` / `node server.js`), Frontend (`npm run dev`), and Environment Variables table.
* Seed instructions & sample test accounts (without committing real secrets).
* Full 8-endpoint API documentation table.
* Richardson Maturity Model (2-line Level 2 explanation).
* Bundle-size comparison table (Before vs After `React.lazy`, 2 rows).
* Cache `MISS` vs `HIT` response-time table (3 runs + averages + 1-sentence comparison).
* Scaling analysis (3–5 lines covering 3 instances, `node-cache`, `EventEmitter`, Redis, and message queue).

---

## O. Git Commit Strategy

1. `chore: add env examples, backend scaffold, and mongoose schemas` (Tasks 4 setup + `.env.example`)
2. `feat(backend): implement express REST API, JWT auth, and middleware pipeline` (Task 3)
3. `feat(backend): add hub node-cache and async EventEmitter notifications` (Task 5)
4. `feat(frontend): build React router, AuthContext, ParcelCard, and pages` (Task 1)
5. `feat(frontend): connect API, client-side filtering, and lazy-loaded AgentPanel` (Task 2)
6. `docs: add README with setup, API docs, benchmarks, and scaling analysis` (Final verification & docs)

---

## P. Risk Analysis & Mitigations

| Risk / Common Failure | Prevention |
| :--- | :--- |
| **Mongoose collection naming vs model name** | Use standard `mongoose.model('Customer', ...)`, `'Hub'`, `'Parcel'` (creates `customers`, `hubs`, `parcels` in Compass). |
| **`ParcelCard` uses `trackingId` while cancel endpoint uses `:id`** | Keep `ParcelCard` strictly calling `onCancel(trackingId)`, and resolve `parcel._id` inside `MyParcelsPage` from `parcels` state before calling `PATCH /api/v1/parcels/:id/cancel`. |
| **CORS preflight blocked for `Authorization` / `PATCH`** | Configure Express CORS headers at the very top of `server.js` (allowing `http://localhost:5173`, `GET/POST/PATCH/OPTIONS`, `Content-Type`, `Authorization`). |
| **`requestLogger` shows `200` on errors or misses timing** | Attach `res.on('finish', ...)` with `process.hrtime.bigint()` at the top of `requestLogger` so the final status code is captured after error handlers run. |
| **Accidental `.env` commit or missing `AgentPanel` build proof** | Verify `git status` before every commit; run the static-import `npm run build` *before* converting `AgentPanel` to `React.lazy` so you have real before/after numbers. |
| **Unhandled promise inside `notificationListener`** | Wrap the async delay & notification logic in `try/catch` inside the listener so failures log cleanly and never crash Node. |

---

## Q. Estimated Time Allocation (3-Hour Exam Window)

* **0:00 – 0:35 (35 mins)**: Task 4 — Backend scaffold, `.env`, Mongoose schemas, compound index, seed script + Compass check.
* **0:35 – 1:15 (40 mins)**: Task 3 — 4 middleware files, error mapper, 8 REST endpoints + quick Postman smoke tests.
* **1:15 – 1:40 (25 mins)**: Task 5 — `node-cache` (`X-Cache` + invalidation) and `EventEmitter` listener + console verification.
* **1:40 – 2:15 (35 mins)**: Task 1 & Task 2 — `AuthContext`, `NavBar`, `ProtectedRoute`, `ParcelCard`, all 4 pages, pre-lazy `build`, then `React.lazy` + API wiring + post-lazy `build`.
* **2:15 – 2:45 (30 mins)**: Full Postman benchmarks (`MISS`/`HIT`, 201, 400/409), DevTools Slow 3G capture, and `README.md` completion.
* **2:45 – 3:00 (15 mins)**: Assemble `D25IT125_SetA_Report.pdf`, final `git push`, verify public GitHub repo & commit SHA, and submit via Google Form.
