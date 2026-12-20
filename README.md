# CloudLens

## 1. Cloud cost simulator

A team has a $1,100 monthly budget and an estimated bill of $1,206.60. Which resources should it change first? CloudLens lets a developer model changes, compare savings and keep a history of alternatives. All prices and workloads are simulated. No cloud account or real infrastructure is involved.

![CloudLens showing eight resources and four recommendations](docs/overview.png)

## 2. Features

- Add, edit, pause or remove compute, database and cache resources. Search by name and filter by service.
- Compare service costs, utilization, budget consumption and possible savings as you edit.
- Apply one recommendation or choose **Fit to budget** for the fewest suggested changes in the current pass.
- Discard a draft or save it as a new baseline. Load earlier versions into a draft without overwriting history.
- Inspect the hourly rate table and assumptions in **Pricing model**.

### How the planner works

Monthly cost in cents is the sum of each hourly rate multiplied by its active hours. The model allows 0–730 hours. A paused resource costs zero. For a running resource, the engine suggests pausing when CPU and memory are both below 10%. Otherwise, it suggests going down one tier if doubling both readings keeps each at or below 75%. It never downsizes the smallest tier. Manually editing size requires entering your own projected utilization.

The planner sorts independent suggestions by savings and takes the largest first until the bill fits. No other set of the same size can save more, so the first prefix that meets the target uses the fewest changes. This takes O(n log n) time and O(n) space. It can overshoot the target. If every current suggestion combined falls short, the app reports the remaining gap. The model ignores service dependencies, storage, traffic, discounts and performance guarantees.

## 3. Technology

| Layer | Tools |
| --- | --- |
| Interface | React, Vite, CSS, Lucide, locally bundled Inter |
| API | Node.js, Express 5 |
| Storage | MongoDB with the official Node.js driver |
| Testing | Node test runner, strict assertions and a real MongoDB collection |

## 4. Architecture

| Path | Responsibility |
| --- | --- |
| client/src/main.jsx | Draft state, navigation, budget and version history |
| client/src/Overview.jsx | Cost breakdown and recommendations |
| client/src/Inventory.jsx and Editor.jsx | Filtering, form inputs and resource actions |
| client/src/common.jsx | API requests, currency and service icons |
| shared/engine.js | Pricing, recommendation rules, sample data and budget planner |
| server/index.js | Database connection and local HTTP listener |
| server/app.js and validate.js | Routes, validation and conflict handling |
| tests/cloud.test.js | Unit and API integration checks |

React calculates previews locally. Express validates the submitted snapshot and recomputes its bill using the same pricing module. MongoDB stores each version as one document in **cloudlens.plans**. Keeping the resource list and budget together allows a single insert to save a consistent snapshot. The server creates version 1 on first launch.

| Endpoint | Contract |
| --- | --- |
| GET /api/plans | Latest 30 snapshots, newest first |
| POST /api/plans | Send base version, title, budget in whole dollars and rows. Returns 201 with a snapshot and bill in cents. |

A resource has id, name, type, size (0–3), hours, cpu and memory. Names must be unique ignoring case. The server limits each plan to 100 resources. Invalid plans return 400. A stale base returns 409. If two tabs submit simultaneously, both target the same next numeric MongoDB _id, so only one insert succeeds. Reloading discards unsaved edits.

## 5. Setup and installation

Use Node.js 22.13+ or 24, npm and one MongoDB option.

- **Local MongoDB Community** — start the service on port 27017. The default is mongodb://127.0.0.1:27017/cloudlens. No configuration file is needed.
- **MongoDB Atlas** — create a database user with read/write access to cloudlens and allow your current IP address. Copy .env.example to .env in the root. Set MONGODB_URI to the Drivers connection string with /cloudlens before the query string. Encode special characters in credentials. Keep .env out of Git.

Open a terminal in the directory containing package.json and install the locked dependencies.

~~~sh
npm ci
~~~

## 6. Run and test

~~~sh
npm run build
npm start
~~~

Open [CloudLens](http://127.0.0.1:3000). Express serves the React build and the API on the same port. Rebuild after frontend changes and restart Node after server or shared module changes.

Run `npm test` with local MongoDB running. For remote tests, set TEST_MONGODB_URI in the shell to a dedicated test database. The integration test creates and drops a uniquely named collection. Tests cover recommendation boundaries, invalid inputs, totals, budget feasibility, version conflicts and persistence.

**Limitations** — One shared local workspace with no sign-in or user isolation. Keep the server local. Version history shows the latest 30 saves, while older versions remain in MongoDB. Drafts live in browser memory. The data represents manually entered estimates.

## 7. One-minute demo

1. With the initial inventory, note $1,206.60 in monthly costs and $273.00 in potential savings.
2. Click **Fit to budget**. Pausing staging-worker saves $116.80, bringing the estimate to $1,089.80.
3. Click **Downsize** on analytics-replica. Its projected memory reaches 62% and the estimate drops another $86.80 to $1,003.00.
4. Save as **Lean staging**, refresh and open **History**. Load the initial version to compare. Choose **Discard draft** to return to the saved plan.

[Version history](docs/history.png) · [Mobile layout](docs/mobile.png)

## 8. AI development experience

Codex assisted with implementation, tests and browser checks. The build, six automated tests and a Chromium walkthrough passed in the development environment. The walkthrough included fitting the budget, discarding edits, saving and reloading a scenario, loading history, editing inventory and triggering a budget warning.

The required [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) was unavailable in that environment. The following activities are planned and still need actual Code0 results.

## 9. Code0 activity log

| Task | Prompt for Code0 | Independent verification | Actual advice and outcome |
| --- | --- | --- | --- |
| Budget algorithm | Review budgetPlan in shared/engine.js. Under which assumptions does greedy selection minimize change count? | Compare the $1,100, $1,000 and $900 cases with hand calculations and npm test. | Pending |
| API validation | Suggest tests for the 100-resource cap and whitespace in names. | Add boundary cases to tests/cloud.test.js and run npm test. | Pending |
| Save conflicts | Explain the race between reading the latest plan and inserting the next version. | Open two tabs, save different drafts and verify that only one creates a version. Check HTTP 409 in DevTools. | Pending |
