# SwiftParcel – Courier Booking & Tracking System

SwiftParcel is a full-stack courier booking and parcel tracking platform developed for **ITUE301: Advanced Web Development Frameworks** (CHARUSAT, Set A). It replaces manual phone booking and spreadsheet tracking with authenticated customer self-service, role-based agent updates, and structured REST APIs.

---

## Technology Stack

- **Frontend:** React.js, Vite, React Router DOM, React Context API, JavaScript
- **Backend:** Node.js, Express.js, JWT (`jsonwebtoken`), `bcrypt`, `node-cache`, Node.js `EventEmitter`, `dotenv`
- **Database:** MongoDB, Mongoose

---

## Project Structure

```text
SwiftParcel/
├── backend/
│   ├── config/
│   │   ├── cache.js
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── hubController.js
│   │   └── parcelController.js
│   ├── events/
│   │   ├── notificationListener.js
│   │   └── parcelEvents.js
│   ├── middleware/
│   │   ├── requestLogger.js
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── validateParcel.js
│   │   └── errorHandler.js
│   ├── models/
│   │   ├── Customer.js
│   │   ├── Hub.js
│   │   └── Parcel.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── hubRoutes.js
│   │   └── parcelRoutes.js
│   ├── seed/
│   │   └── seedData.js
│   ├── utils/
│   │   └── charge.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── NavBar.jsx
│   │   │   ├── ParcelCard.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/
│   │   │   ├── AuthContext.jsx
│   │   │   └── useAuth.js
│   │   ├── pages/
│   │   │   ├── AgentPanel.jsx
│   │   │   ├── BookParcelPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   └── MyParcelsPage.jsx
│   │   ├── routes/
│   │   │   └── AppRoutes.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.css
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## Getting Started

### 1. MongoDB Setup

1. Start MongoDB Community Server locally (`mongodb://127.0.0.1:27017`).
2. Optionally open **MongoDB Compass** and connect to `mongodb://127.0.0.1:27017/swiftparcel` to inspect collections (`customers`, `hubs`, `parcels`).

### 2. Backend Setup

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Edit `backend/.env` with your local `MONGO_URI`, `JWT_SECRET`, `PORT`, and seed agent credentials (`AGENT_EMAIL`, `AGENT_PASSWORD`). Do not commit `backend/.env`.

Seed hubs and the initial agent account (idempotent):

```powershell
npm run seed
```

Start the backend server:

```powershell
npm start
# or
node server.js
```

Health check endpoint: `GET http://localhost:5000/health`

### 3. Frontend Setup

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

`frontend/.env` configures `VITE_API_URL=http://localhost:5000/api/v1` (do not commit `.env`).

---

## REST API Documentation

Base URL: `/api/v1`

| Method | Endpoint | Auth Required | Required Role | Purpose | Success Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | No | Public | Register a new customer (`role` forced to `customer`) | `201` |
| `POST` | `/api/v1/auth/login` | No | Public | Verify credentials and issue a 1-hour JWT | `200` |
| `GET` | `/api/v1/hubs` | No | Public | List all courier hubs | `200` |
| `PATCH` | `/api/v1/hubs/:id` | Yes (Bearer JWT) | `agent` | Toggle hub `isOperational` status | `200` |
| `POST` | `/api/v1/parcels` | Yes (Bearer JWT) | `customer` | Book a parcel (server-computed charge & `trackingId`) | `201` |
| `GET` | `/api/v1/parcels/my` | Yes (Bearer JWT) | `customer` | List logged-in customer's parcels (newest first) | `200` |
| `PATCH` | `/api/v1/parcels/:id/cancel` | Yes (Bearer JWT) | `customer` (Owner) | Cancel own `booked` parcel (`403` if non-owner) | `200` |
| `PATCH` | `/api/v1/parcels/:id/status` | Yes (Bearer JWT) | `agent` | Advance parcel to the next workflow stage | `200` |

---

## Authentication and Authorization

- **Customer Registration (`POST /api/v1/auth/register`):** Validates `name`, `email`, and `password`, hashes passwords with `bcrypt` (10 salt rounds), ignores any client-supplied `role` by forcing `role: "customer"`, and omits password hashes from responses.
- **Login & JWT (`POST /api/v1/auth/login`):** Explicitly queries `Customer` with `.select('+password')`, verifies the hash via `bcrypt.compare()`, and signs a JWT payload `{ id, role }` using `JWT_SECRET` with a **1-hour (`1h`)** expiry.
- **Bearer Authentication (`authGuard`):** Extracts `Authorization: Bearer <token>`, verifies the signature and expiration, attaches `req.user = { id, role }`, and rejects missing, malformed, or expired tokens with `401`.
- **Role-Based Authorization (`authorize`):** Checks `req.user.role` against allowed roles and returns `403` when unauthorized. Parcel cancellation additionally checks `parcel.customerId.toString() === req.user.id`.

---

## Middleware Pipeline

Execution order in `backend/server.js`:

1. **CORS Headers** — Allows `http://localhost:5173`, methods `GET, POST, PATCH, OPTIONS`, and headers `Content-Type, Authorization`.
2. **`backend/middleware/requestLogger.js`** — Global logger using `res.on('finish')` to log `[METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]`.
3. **`express.json()`** — Parses JSON request payloads.
4. **Route Handlers** — `authRoutes.js`, `hubRoutes.js`, and `parcelRoutes.js` (protected routes apply `authGuard`, `authorize(...)`, and `validateParcel.js` before DB operations).
5. **`notFoundHandler` (`backend/middleware/errorHandler.js`)** — Returns JSON `404` for unknown routes.
6. **`errorHandler` (`backend/middleware/errorHandler.js`)** — Registered last to return structured `{ success: false, message }` responses.

---

## Error Handling

`backend/middleware/errorHandler.js` maps errors consistently without exposing stack traces:

- `400 Bad Request` — Validation failures (`validateParcel`, Mongoose `ValidationError`), invalid ObjectIds (`CastError`), non-operational hubs, invalid status transitions, malformed JSON.
- `401 Unauthorized` — Missing, invalid, or expired Bearer JWT, or invalid login credentials.
- `403 Forbidden` — Role mismatch in `authorize(...)` or cancelling another customer's parcel.
- `404 Not Found` — Unknown route or non-existent hub/parcel ID.
- `409 Conflict` — MongoDB duplicate key error (`11000`, e.g., duplicate email).
- `500 Internal Server Error` — Unexpected server errors.

---

## Richardson Maturity Model

This API reaches **Richardson Maturity Model Level 2** because it organizes endpoints around domain-specific resource URIs (`/api/v1/hubs`, `/api/v1/parcels`) and uses standard HTTP verbs (`GET`, `POST`, `PATCH`) paired with semantically accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not yet implement HATEOAS hypermedia links required for Level 3.

---

## API Testing

### Sample Requests (Postman / Thunder Client)

1. **Register Customer (`POST http://localhost:5000/api/v1/auth/register`)**

```json
{
  "name": "Test Customer",
  "email": "customer@example.com",
  "password": "Customer@123",
  "phone": "9876543210",
  "role": "agent"
}
```
*Expected:* `201 Created` with `"role": "customer"` and no `password` field. Repeating returns `409 Conflict`.

2. **Login (`POST http://localhost:5000/api/v1/auth/login`)**

```json
{
  "email": "customer@example.com",
  "password": "Customer@123"
}
```
*Expected:* `200 OK` with JWT token (for agent testing, log in using the seeded agent credentials configured in `backend/.env`).

3. **Book Parcel (`POST http://localhost:5000/api/v1/parcels`)**

Header: `Authorization: Bearer <customer_token>`

```json
{
  "originHubId": "<operational_hub_id>",
  "destinationCity": "Mumbai",
  "weightKg": 2,
  "serviceType": "express"
}
```
*Expected:* `201 Created` with server-computed `charge: 135` and `SP...` `trackingId`.

4. **Update Parcel Status (`PATCH http://localhost:5000/api/v1/parcels/:id/status`)**

Header: `Authorization: Bearer <agent_token>`

```json
{
  "status": "in-transit"
}
```
*Expected:* `200 OK`. Attempting to skip directly from `booked` to `delivered` returns `400 Bad Request`.

> **Verification Status:** All 8 endpoints, JWT/role guards, ownership checks, status transitions, error mappings, `NodeCache` `HIT`/`MISS` invalidation, and `EventEmitter` async notifications passed via automated local HTTP verification. Manual Postman/Thunder Client GUI captures remain pending for the final PDF report.

---

## Caching, Event-Driven Notifications & Scaling Analysis (Task 5)

### In-Memory Hub Caching (`node-cache`)

- **Configuration (`backend/config/cache.js`):** Instantiates a shared `NodeCache` with `stdTTL: 60` (60-second TTL) and cache key `hubs:all`.
- **Cache Behavior (`GET /api/v1/hubs`):** Checks `cache.get('hubs:all')`. On hit, returns the cached hubs immediately with header `X-Cache: HIT`. On miss, queries MongoDB, caches the plain hub list for 60 seconds, and sets `X-Cache: MISS`. Errors and failed DB queries are never cached.
- **Invalidation (`PATCH /api/v1/hubs/:id`):** Calls `cache.del('hubs:all')` only after an authorized agent hub update succeeds in MongoDB, ensuring the next `GET /api/v1/hubs` returns `X-Cache: MISS` with fresh data.

#### Measured Cache Response Times (`GET /api/v1/hubs`)

*Collected locally via automated HTTP requests against the running Express + MongoDB instance (Postman GUI measurements should also be captured for the final PDF report):*

| Run | Cache `MISS` (ms) | Cache `HIT` (ms) |
| :--- | :--- | :--- |
| Run 1 | 5.20 | 0.98 |
| Run 2 | 2.17 | 0.98 |
| Run 3 | 2.61 | 0.90 |
| **Average** | **3.33** | **0.95** |

Serving `GET /api/v1/hubs` from `NodeCache` reduced average local response time from 3.33 ms (`MISS`, MongoDB round-trip) to 0.95 ms (`HIT`, in-memory lookup) by bypassing database queries on warm requests.

### Event-Driven Asynchronous Notifications (`EventEmitter`)

- **Event Bus (`backend/events/parcelEvents.js`):** Exports a single shared `ParcelEventEmitter` instance extending Node.js `EventEmitter`.
- **Emission (`POST /api/v1/parcels`):** Only after `Parcel.create()` succeeds, the controller fetches the customer's email and emits `parcel-booked` with `{ trackingId, destinationCity, email }`, returning `201 Created` immediately without awaiting the listener.
- **Listener (`backend/events/notificationListener.js`):** Registered once during server startup in `backend/server.js`. Simulates an SMS notification with a 2-second async delay, logs `[NOTIFY] start` and `[NOTIFY] done` with ISO timestamps, `trackingId`, and `email`, and catches errors internally so notification failures never crash the server.

### Horizontal Scaling Analysis

If SwiftParcel is deployed across three load-balanced backend instances, each instance maintains its own isolated in-memory `NodeCache` and in-process `EventEmitter`, causing inconsistent/stale cache state between instances and preventing events emitted on one instance from being processed or coordinated across others. To achieve stateless horizontal scaling, replace `node-cache` with a shared distributed cache such as **Redis** and replace the in-process `EventEmitter` with an external message broker or job queue such as **RabbitMQ** or **BullMQ** (backed by Redis). *(Note: the current examination implementation runs single-instance in-memory caching and events and does not yet include Redis or a message broker.)*

---

## Frontend Architecture, Routing & State (Task 1)

### Routes & Access Control

| Route | Component | Access | Notes |
| :--- | :--- | :--- | :--- |
| `/` | `LoginPage` | Public | Controlled email/password form wired to `POST /auth/login` |
| `/book` | `BookParcelPage` | Authenticated | Redirects unauthenticated users to `/`; live render-derived charge estimate (`₹50 + ₹20 × kg`, `× 1.5` rounded for `express`) |
| `/my-parcels` | `MyParcelsPage` | Authenticated | Renders `ParcelCard` items with client-side status filter (`All`, `booked`, `in-transit`, `out-for-delivery`, `delivered`, `cancelled`) |
| `/agent` | `AgentPanel` | `agent` only | Lazy-loaded via `React.lazy()` + `Suspense` (`"Loading agent tools..."`); redirects non-agents to `/my-parcels` |

### Key Components & State

- **`AuthContext` (`frontend/src/context/AuthContext.jsx` & `useAuth.js`):** Manages `{ customer, token, role }`, `login()`, and `logout()`, with `ProtectedRoute` enforcing token and role checks centrally.
- **`NavBar` (`frontend/src/components/NavBar.jsx`):** Uses React Router `<Link>` / `<NavLink>` for client-side navigation without full-page reloads, adapting links by authentication state and role.
- **`ParcelCard` (`frontend/src/components/ParcelCard.jsx`):** Presentational component accepting `trackingId`, `destinationCity`, `weightKg`, `serviceType`, `status`, `charge`, and `onCancel`, rendering a colour-mapped status badge, `EXPRESS` badge (`serviceType === 'express'`), and `Cancel` button (`status === 'booked'`) calling `onCancel(trackingId)`.

> **Verification Status (Frontend Task 1):** `npm run lint` (`eslint .`) passed with 0 errors/warnings and `npm run build` produced a separate `AgentPanel` chunk.

---

## Frontend API Integration & Performance Optimization (Task 2)

### API Configuration & Authentication

- **Environment & Client (`frontend/.env.example`, `frontend/src/services/api.js`):** Reads `VITE_API_URL` (`http://localhost:5000/api/v1`), attaches `Authorization: Bearer <token>` on authenticated calls, and triggers `onUnauthorized()` on HTTP `401`.
- **Login Flow (`LoginPage.jsx`):** Submits credentials to `POST /auth/login`, stores `{ customer, token, role }` in `AuthContext` without logging or displaying the JWT, redirects `customer` users to `/my-parcels` and `agent` users to `/agent`, and surfaces API errors for invalid credentials.
- **Logout & `401` Handling:** `logout()` clears React state and `localStorage` so `ProtectedRoute` redirects unauthenticated requests back to `/`. Any `401` response in `MyParcelsPage`, `BookParcelPage`, or `AgentPanel` logs the user out and redirects to `/`.

### Booking, Tracking, Filtering & Cancellation

- **Hub Loading & Parcel Booking (`BookParcelPage.jsx`):** Fetches hubs from `GET /hubs`, disables non-operational hubs in the dropdown, preserves the informational render-derived charge estimate, submits only `{ originHubId, destinationCity, weightKg, serviceType }` to `POST /parcels`, and displays the server-returned `trackingId` and authoritative `charge`.
- **My Parcels & Client-Side Filtering (`MyParcelsPage.jsx`):** Fetches `GET /parcels/my` inside `useEffect()`, shows loading/empty states and `"Unable to load your parcels. Please try again."` on failure, and filters the in-memory `parcels` array client-side across `All`, `booked`, `in-transit`, `out-for-delivery`, `delivered`, and `cancelled` without issuing extra API requests.
- **Single-Item Cancellation:** `ParcelCard` invokes `onCancel(trackingId)`, `MyParcelsPage` resolves the matching `_id` from local state, sends `PATCH /parcels/:id/cancel`, and updates only that parcel in state from the response without refetching the list.
- **Agent Workspace (`AgentPanel.jsx`):** Remains lazy-loaded via `React.lazy()` + `Suspense` (`"Loading agent tools..."`), accessible only to `role === 'agent'`, and integrates `PATCH /hubs/:id` and `PATCH /parcels/:id/status`.

### Production Bundle Size Comparison (`npm run build`)

Measured on the Task 2 codebase using Vite `v8.4.2`:

| Build Mode | Main JS Bundle | Main Gzip | Separate `AgentPanel` Chunk | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Before Lazy Loading** (eager import) | `274.91 kB` | `86.41 kB` | None (`0` chunks) | `AgentPanel` bundled directly into `index-*.js` |
| **After Lazy Loading** (`React.lazy` + `Suspense`) | `273.64 kB` | `86.64 kB` | `3.36 kB` (`1.33 kB` gzip) | `AgentPanel-*.js` emitted as a separate on-demand chunk |

*(Verified via bundle inspection that `AgentPanel` UI code is absent from `dist/assets/index-*.js` and isolated in `dist/assets/AgentPanel-*.js`.)*

### Browser Lazy-Loading Verification (`Slow 3G`)

1. Start both servers (`backend`: `npm start`, `frontend`: `npm run dev` or `npm run preview -- --port 5173`).
2. Open Chrome DevTools → **Network** tab → set throttling to **Slow 3G** and clear logs.
3. Log in as a customer and navigate to `/my-parcels` — confirm no `AgentPanel` chunk/module request is made.
4. Log in as an agent and navigate to `/agent` — confirm `"Loading agent tools..."` appears briefly while `AgentPanel` downloads on demand.

> **Verification Status (Task 2):** `npm run lint` (`eslint .`) passed with 0 errors/warnings, `npm run build` verified exact before/after bundle sizes, and all integrated API endpoints passed contract verification against the live backend. Interactive Chrome DevTools (`Slow 3G`) verification and screenshots remain for manual capture in your browser (automated Chrome DevTools connection was unavailable because remote debugging was not enabled in Chrome).
