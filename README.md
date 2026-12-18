# SubTrack: subscription & cloud spend tracker

**SubTrack** keeps every recurring bill (cloud accounts, SaaS tools, streaming) in one place. It shows what you really pay per month, warns you before things renew, and makes unused spend easy to find and cancel.

Built with the **MERN stack** (MongoDB, Express.js, React, Node.js).

> **Live demo:** https://subtrack-4efy.onrender.com (free hosting, so the first visit can take up to a minute to wake up)
> **Demo login:** `demo@subtrack.dev` / `Demo@1234`

---

## The problem

Students, freelancers and small dev teams pay for many recurring services: cloud accounts (AWS, Vercel, MongoDB Atlas), developer tools (GitHub Copilot, JetBrains), SaaS (Notion, Figma) and personal subscriptions. They are spread across different emails and cards, billed monthly, quarterly or yearly. People lose track of:

- **what** they pay for, and who owns each one,
- **how much** it really costs per month once yearly plans are spread out,
- **when** each one renews, which leads to surprise charges and paying for tools nobody uses.

SubTrack answers those three questions on one dashboard.

## Features

| Feature | Problem it solves |
|---|---|
| Accounts with secure login (JWT in an httpOnly cookie); each user sees only their own data | Spend data is private |
| Add, edit and delete subscriptions: name, provider, category, cost, billing cycle, next renewal, status, owner, notes, link | "What am I paying for?" |
| List with search (name, provider, owner), status/category filters, sorting and pagination; filters are kept in the URL | Finding forgotten subscriptions |
| Dashboard: **monthly and yearly spend** (quarterly ÷ 3, yearly ÷ 12), spend by category, active / paused / cancelled counts | "What do I really pay per month?" |
| **Upcoming renewals** (next 30 days), **this week** count, and an **overdue** list | No surprise renewals |
| **Mark as renewed** moves the renewal date forward one billing cycle (Jan 31 → Feb 28/29) | Keeps dates right without retyping them |
| Paused / cancelled status, excluded from spend | Shows what cancelling saves |
| Validation in the browser **and** the API, clear error messages, loading, empty and error states, toasts, delete confirmation | Easy to use, hard to break |

### User workflows

1. **Onboard:** register → logged in → empty dashboard prompting "Add your first subscription".
2. **Track:** add a subscription → validated → appears in the list, dashboard totals update.
3. **Review:** dashboard → monthly spend, category split, what renews soon or is overdue.
4. **Renew:** "Mark renewed" → next renewal date moves forward one cycle.
5. **Clean up:** filter by category, sort by cost → cancel or delete unused ones → monthly total drops.
6. **Session:** log out → protected pages send you to login, and you come back where you were after logging in.

## Technologies

| Layer | Tech |
|---|---|
| Frontend | React 18, React Router 6, Vite 6, Tailwind CSS 3, Axios |
| Backend | Node.js 20+, Express 4, Zod (validation), JSON Web Tokens, bcryptjs, helmet, express-rate-limit |
| Database | MongoDB 7 with Mongoose 8 (aggregation pipeline for stats) |
| Testing | Jest + Supertest + mongodb-memory-server (API), Vitest + React Testing Library (UI) |
| Tooling | ESLint, Prettier, GitHub Actions CI, Docker Compose (local MongoDB) |
| AI tool | [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) |

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[React pages] --> API[api/* modules<br/>axios + ApiRequestError]
  end
  API -- "JSON over HTTPS<br/>httpOnly cookie" --> R
  subgraph Server [Express API]
    R[routes] --> V[validate<br/>Zod schemas] --> C[controllers<br/>HTTP in/out] --> S[services<br/>business logic] --> M[Mongoose models]
    R -.-> A[requireAuth<br/>JWT cookie]
    E[central errorHandler<br/>error JSON]
  end
  M --> DB[(MongoDB)]
```

**Backend layers.** Each layer has one job:
- **routes** wire URL + middleware to a controller.
- **validate** parses `body`/`query`/`params` with Zod and puts the clean result on `req.valid`. Unknown fields are stripped, so a client can't set `user` and take over someone else's record.
- **controllers** only translate HTTP ↔ service calls.
- **services** hold the logic and every database query. **Every query is scoped to the logged-in user**: another user's record returns 404, so IDs can't be probed.
- **errorHandler** turns every error (validation, bad ID, duplicate email, expired session, bad JSON, unexpected) into one shape: `{ "error": { "code", "message", "details?" } }`.

**Frontend.** Pages fetch through `src/api/*` modules, which turn failures into an `ApiRequestError` with per-field errors for forms. `AuthProvider` restores the session on load (`GET /api/auth/me`) and sends the user to login when any request comes back 401. A small `useApi` hook handles loading, error and reload states and ignores stale responses.

```
subtrack/
├── server/
│   ├── src/
│   │   ├── app.js            # Express app (no listen); used by tests and server.js
│   │   ├── server.js         # connect to MongoDB, listen, graceful shutdown
│   │   ├── config/           # env.js (validated env, fail fast), db.js
│   │   ├── routes/ controllers/ services/ models/ validators/
│   │   ├── middleware/       # auth, validate, originCheck, serveClient, errorHandler, notFound
│   │   └── utils/            # ApiError, asyncHandler, authCookie, billing (date math)
│   ├── scripts/seed.js       # demo data
│   └── tests/                # Jest + Supertest + in-memory MongoDB
├── client/
│   └── src/
│       ├── api/ context/ hooks/ components/ pages/ utils/
│       └── test/             # test setup + render helper
├── docs/                     # CODE0_USAGE.md (how Code0 was used), screenshots
├── docker-compose.yml        # local MongoDB
└── .github/workflows/ci.yml  # lint + test + build on every push / PR
```

### API

All routes are under `/api`. Everything except `health`, `register`, `login` and `logout` needs the session cookie.

| Method | Path | Description |
|---|---|---|
| GET | `/health` | API and database status |
| POST | `/auth/register` | Create account (`name`, `email`, `password`, `currency?`) and log in |
| POST | `/auth/login` | Log in (`email`, `password`) |
| POST | `/auth/logout` | Clear the session cookie |
| GET | `/auth/me` | Current user |
| GET | `/subscriptions` | List: `q`, `status`, `category`, `sort` (`renewal`, `-renewal`, `cost`, `-cost`, `name`, `newest`), `page`, `limit` (≤ 100) |
| POST | `/subscriptions` | Create |
| GET | `/subscriptions/:id` | Read one |
| PATCH | `/subscriptions/:id` | Update some fields |
| DELETE | `/subscriptions/:id` | Delete |
| POST | `/subscriptions/:id/renew` | Move the renewal date forward one billing cycle |
| GET | `/stats/summary` | Monthly/yearly totals, by category, status counts, upcoming and overdue renewals |

Example error:
```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Request validation failed",
  "details": [{ "field": "cost", "message": "Cost cannot be negative" }] } }
```

### Security measures

- Passwords hashed with bcrypt. The 72-byte bcrypt limit is enforced, so long passwords aren't silently cut short.
- Session JWT in an **httpOnly** cookie: page JavaScript can't read it. In production it's `Secure` + `SameSite=None`.
- **CSRF protection:** state-changing requests from other websites are rejected (`403 FORBIDDEN_ORIGIN`). CORS alone does not stop them.
- Rate limit on login and register (20 per 15 minutes per IP). Login gives the same message for an unknown email and a wrong password.
- Only `http(s)` links can be stored (blocks `javascript:` links, which would be stored XSS).
- helmet security headers, a 10 kb body limit, regex-escaped search, and no stack traces in production responses.

## Setup and installation

**Requirements:** Node.js 20+, npm, and either Docker (for local MongoDB) or a MongoDB Atlas connection string.

```bash
git clone https://github.com/sahil123-glitch/Subtrack.git
cd Subtrack

# 1. Database: start MongoDB locally (or use an Atlas URI in step 2)
docker compose up -d

# 2. Server config
cp server/.env.example server/.env      # then edit if needed
#    JWT_SECRET: generate one with
#    node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# 3. Install dependencies
npm --prefix server install
npm --prefix client install

# 4. Optional: demo data (demo@subtrack.dev / Demo@1234)
npm --prefix server run seed
```

| Server variable (`server/.env`) | Default / example | Purpose |
|---|---|---|
| `NODE_ENV` | `development` | `production` turns on Secure / SameSite=None cookies and hides stack traces |
| `PORT` | `5000` | API port |
| `MONGODB_URI` | `mongodb://localhost:27017/subtrack` | MongoDB connection |
| `JWT_SECRET` | (required, ≥ 16 chars) | Signs session tokens. The example value is refused in production. |
| `JWT_EXPIRES_DAYS` | `7` | Session length |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Frontend URL(s) allowed to call the API, comma-separated |

| Client variable (`client/.env`) | Purpose |
|---|---|
| `VITE_API_URL` | Leave empty locally (Vite proxies `/api`). Also leave empty in production when Express serves the client. Set it to the API's URL only if the frontend is hosted separately. |

## Running the application

```bash
# terminal 1: API on http://localhost:5000
npm --prefix server run dev

# terminal 2: web app on http://localhost:5173
npm --prefix client run dev
```

Open http://localhost:5173 and register, or log in with the demo account.

### Tests and checks

```bash
npm --prefix server test            # 112 API + unit tests (in-memory MongoDB, no Docker needed)
npm --prefix client test            # 44 component + unit tests
npm --prefix server run lint
npm --prefix client run lint
npm --prefix client run build
```

The same checks run in **GitHub Actions** on every push and pull request (`.github/workflows/ci.yml`).

**What the tests cover:**
- **API tests** check the status code, the response body *and* the database state afterwards.
- **Auth:** register, login, logout, duplicate email, tampered token, password byte limit.
- **Subscriptions:** create/read/update/delete, filters, search, sorting, paging and validation.
- **Isolation:** another user's data can't be read, changed, renewed or deleted.
- **Renewal dates:** including Jan 31 → Feb 28/29.
- **Stats:** totals checked by hand, plus the 7- and 30-day window edges.
- **Other server checks:** CSRF, production config, seed data, and one test that walks all six workflows end to end.
- **UI tests:** login, the subscription form, the protected route, the list (filters, delete confirmation), the dashboard and app-level routing.

## Screenshots

Taken from the live site.

| Dashboard | Subscriptions | Add / edit |
|---|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Subscriptions list](docs/screenshots/subscriptions.png) | ![Edit form](docs/screenshots/form.png) |

| Login | Validation errors | Empty state |
|---|---|---|
| ![Login page](docs/screenshots/login.png) | ![Form validation errors](docs/screenshots/validation.png) | ![Empty dashboard](docs/screenshots/empty.png) |

## Deployment

The live demo runs as **one Render web service** with a free **MongoDB Atlas** cluster. In production Express serves the built React app as well as the API, so both share one origin. This keeps the login cookie first-party: Safari and private windows block cookies from a separate API domain.

1. **Database:** create a free Atlas cluster and a database user with `readWrite` on the `subtrack` database only. Allow your host's IP (or `0.0.0.0/0` if it has no fixed IP) and copy the connection string.
2. **Web service** (Render, Node runtime, root directory left empty):
   - Build: `npm ci --prefix server --omit=dev && npm ci --prefix client --include=dev && npm run build --prefix client`
   - Start: `CLIENT_ORIGIN=$RENDER_EXTERNAL_URL npm start --prefix server`
   - Environment: `NODE_ENV=production`, `NODE_VERSION=22`, `MONGODB_URI`, and a new random `JWT_SECRET`. Leave `VITE_API_URL` unset.
   - Health check: `/api/health`
3. **Demo data (optional):** from your machine, run `MONGODB_URI=<atlas-uri> npm --prefix server run seed`. This resets only the demo account.

Hosting the frontend separately (Vercel, Netlify) also works: set `VITE_API_URL` to the API's URL and `CLIENT_ORIGIN` to the frontend's. Both must use HTTPS, and browsers that block third-party cookies won't stay logged in.

## Bugs found and fixed

| Bug | How it was found | Fix | Guarded by |
|---|---|---|---|
| A subscription link could be `javascript:alert(...)`: stored XSS once shown as a link | Code0 test-writer review | Only `http:`/`https:` URLs accepted (server and form) | `subscriptions.test.js`, `SubscriptionForm.test.jsx` |
| Yearly total for a ₹1000/yr plan showed ₹999.96 (rounded monthly × 12) | Code0 test-writer review | Round only at the end | `stats.test.js` |
| `toString` / `__proto__` counted as valid billing cycles in the date helper | Code0 test-writer review | `Object.hasOwn` lookup | `billing.test.js` |
| Passwords over 72 *bytes* (e.g. accented characters) were silently truncated by bcrypt | Code0 test-writer review | Limit measured in UTF-8 bytes | `auth.test.js` |
| Search box could drop characters typed while an earlier search was still updating the URL | Code0 build review | Track the last value sent | No automated test for the timing; checked by reading the code |
| Other websites could make a logged-in browser renew, edit or log out: CORS hides responses but doesn't block requests | End-to-end review of client ↔ server | `originCheck` middleware rejects foreign origins on non-GET requests | `originCheck.test.js` |
| Stats tests could fail when run across UTC midnight | Code0 test-writer review | Boundary tests pin "today" | `stats.test.js` |

## Known limitations

- **Month-end renewals drift:** renewing a subscription due on the 31st moves it to Feb 28, then Mar 28, and it stays on the 28th. Fixing it would mean storing the original billing day.
- **Dates are UTC calendar days:** "today" for the renewal window is the UTC date, so near midnight in far-off timezones a renewal can show one day early or late.
- **One currency per user:** no currency conversion. The currency only changes how amounts are formatted.
- **Reminders are in-app only:** no email notifications or scheduled jobs.
- **Sessions:** a single 7-day JWT, with no refresh tokens and no server-side revocation. There is no account editing or deletion yet.
- **No shared team workspaces:** "owner" is a free-text label.
- **Hosting:** the free tier sleeps when idle, so the first request can take up to a minute.
- **Shared demo account:** anyone can edit its data, so it may not match the screenshots.

## AI development experience: how I used Code0

I built SubTrack in VS Code with **Code0** as my AI development tool, for planning, writing code, reviewing tests and debugging.

**How I worked with it:**
- **Plan first:** Code0 asked me to choose the problem, auth model, stack and testing approach before writing any code. When its problem statements were all about job searching I pushed back, and we settled on the cloud-cost problem. The plan was approved in the Code0 panel and split into four phases of small tasks.
- **Evidence for each task:** every task was closed only with evidence (the lint, test and build output).
- **Specialist agents:** I used Code0's test-writer agent to review the test suite. It found four real bugs, listed in the table above. I decided which findings to fix and which to record as limitations.

_What I checked myself and what I would do differently: **TODO, write this in your own words.**_

### Specific tasks where I used Code0

Full write-ups, with what Code0 did, what I verified, and the outcome, are in **[docs/CODE0_USAGE.md](docs/CODE0_USAGE.md)**.

1. **Problem framing and project plan:** decisions, architecture and the task breakdown.
2. **API structure, validation and central error handling:** the layered Express API with Zod and one error format.
3. **The dashboard stats aggregation:** a MongoDB pipeline that shares its billing-cycle table with the JavaScript date helper.
4. **Test review with the test-writer agent:** found the `javascript:` link XSS, the rounding error and two more bugs, each fixed with a regression test.
5. **End-to-end debugging:** found and fixed the cross-site request (CSRF) hole and a search-box race condition.
