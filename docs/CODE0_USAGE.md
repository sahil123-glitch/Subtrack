# How I used Code0 during development

Five development activities where I used the [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0). For each one: what I asked, how Code0 helped, what I verified myself, and the outcome.

> **Note to self before submitting:** each "What I verified" section has suggested checks. Do them, then **replace the TODO with what you actually did and saw, in your own words**. The reviewers grade independent verification, and you'll be asked about it.

---

## 1. Problem framing and project plan

**What I asked:** plan a small MERN app for the challenge, and ask me about each decision.

**How Code0 helped:**
- It opened a planned piece of work and asked me four decisions with recommendations: the problem, the auth model, the stack and how far to test.
- I first picked a job application tracker, and its problem statements were then all about job searching. I pushed back, and it widened the options (cloud cost, incident log, expense splitter, habit planner). I chose **cloud cost / subscription waste**, which fits Frigga's cloud and DevOps focus.
- It wrote a plan in the structure of the brief: problem → features → workflows → API → data → validation → architecture → tests. It split the plan into four phases of small tasks, and I approved it in the Code0 panel.
- When I said I'd host the app at the end, it added a deployment-readiness task. It explained that separate frontend and API domains need cross-site cookie settings, which are cheaper to build in from the start.

**What I verified:**
_TODO. Suggested: read the plan and check every requirement in the brief maps to a section; check the API table covers all six workflows; decide yourself whether JWT in an httpOnly cookie or localStorage is right, and be ready to explain why._

**Outcome:** an approved plan with 16 tasks. Every feature traces back to the problem statement.

---

## 2. API structure, validation and central error handling

**What I asked:** build the backend phase (scaffold, error core, auth, subscriptions, stats, seed).

**How Code0 helped:**
- It generated a layered Express API: routes → Zod `validate` → controllers → services → models.
- It added a central `errorHandler` that maps Zod errors, bad ObjectIds, duplicate keys, JWT errors, bad JSON and oversized bodies to one `{ error: { code, message, details } }` shape.
- Every query is scoped by user, and another user's record returns 404 rather than 403, so IDs can't be probed.
- It wrote Supertest tests alongside each task and closed each task only with lint and test output as evidence.

**What I verified:**
_TODO. Suggested:_
- _Run `npm --prefix server test` and read one test file end to end._
- _With the API running, use Postman or curl to send a bad body (e.g. `cost: -1`) and a malformed id, and check both responses._
- _Log in as two users and confirm one can't fetch the other's subscription by id._
- _Explain why `asyncHandler` is needed in Express 4._

**Outcome:** 12 endpoints, one consistent error format, and per-user data isolation, all covered by tests.

---

## 3. Dashboard stats with a MongoDB aggregation pipeline

**What I asked:** compute monthly spend by category and upcoming renewals.

**How Code0 helped:**
- It wrote an aggregation pipeline: `$match` active subscriptions for the user → `$addFields` monthly cost → `$group` by category.
- It built the `$switch` from the **same** `MONTHS_PER_CYCLE` table the JavaScript `toMonthly` helper uses, so the database and the code can't disagree.
- It pointed out that aggregation pipelines skip Mongoose's type casting, so the user id has to be converted to an `ObjectId` by hand. Without that, the `$match` silently finds nothing.
- It added the `{ user, nextRenewalDate }` index for the renewals query.

**What I verified:**
_TODO. Suggested:_
- _Work out the test case by hand: 3000 monthly + 1200 quarterly + 12000 yearly = 3000 + 400 + 1000 = **4400/month**, and check `stats.test.js` expects exactly that._
- _Seed the demo data and compare the dashboard total with your own calculation from the list page._
- _Try removing the `ObjectId` conversion and watch the test fail._

**Outcome:** dashboard totals are calculated inside MongoDB, and the window edges are tested (day 0, 7, 30 and 31, and overdue).

---

## 4. Test review with Code0's test-writer agent

**What I asked:** review the server test suite, write unit tests for the date maths, and flag bugs.

**How Code0 helped:**
- The test-writer agent drafted `billing.test.js`, covering month-end clamping, leap years, year rollover and input not being mutated.
- It listed the gaps in the existing tests.
- It reported six possible bugs, each with the input that triggers it. Four were real and fixed, each with a regression test:
  - a `javascript:` URL was accepted (stored XSS risk);
  - the yearly total was off by rounding (₹1000/yr showed as ₹999.96);
  - prototype keys such as `toString` were treated as valid billing cycles;
  - passwords were limited in characters rather than bcrypt's 72 bytes.
- One finding was recorded as a known limitation, not fixed: month-end renewals drift.
- One didn't apply: tokens of deleted accounts, since the app has no account deletion.

**What I verified:**
_TODO. Suggested:_
- _For the URL bug, temporarily revert the `isHttpUrl` refine, run the test, see it fail, then restore it._
- _Check the rounding by hand: 1000 / 12 = 83.33 → × 12 = 999.96 versus 1000._
- _Read each fix and explain it in one sentence._

**Outcome:** the server suite grew from 41 to 96 tests, with 4 bugs fixed.

---

## 5. End-to-end debugging of the client ↔ server flow

**What I asked:** run the end-to-end pass and fix what breaks.

**How Code0 helped:**
- It turned the six user workflows into one API test that walks them in order (`workflows.test.js`). It added an app-level React test with the real routing and session handling.
- Reviewing how the client and server fit together, it found a **CSRF hole**. CORS only stops other sites from *reading* responses; their requests still run. With `SameSite=None` cookies in production, another site could have renewed a subscription or logged the user out. Fix: the `originCheck` middleware, tested in `originCheck.test.js`.
- While building the list page, it found a **race in the debounced search box**: a late URL update could overwrite characters typed in the meantime. It fixed this by tracking the last value sent.

**What I verified:**
_TODO. Suggested:_
- _Run both apps with the seed data and walk the six workflows in a browser._
- _From the terminal, send `curl -X POST -H "Origin: https://evil.example" --cookie "subtrack_token=<your token>" http://localhost:5000/api/subscriptions/<id>/renew` and confirm you get 403, then the same with `Origin: http://localhost:5173` and get 200._
- _Type quickly in the search box and confirm no characters are lost._

**Outcome:** all six workflows are covered end to end, and two bugs are fixed. In total there are 107 server tests and 44 client tests, all passing in CI.
