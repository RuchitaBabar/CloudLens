# CloudLens

## 1. Cloud cost simulator

CloudLens is a full-stack cloud cost optimization simulator built using the MERN stack. It helps users analyze infrastructure expenses, identify underutilized resources and evaluate cost-saving strategies through an interactive dashboard. The application integrates a greedy budget optimization algorithm, resource utilization analysis and version-based scenario management, enabling users to make informed infrastructure decisions without requiring a live cloud account or incurring actual cloud expenses.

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

I used [Code0 in VS Code](https://marketplace.visualstudio.com/items?itemName=frigga.code0) to review CloudLens and improve how it handles invalid resource entries. I first requested a read-only review, then approved a focused plan for validation and error handling on the `code0/improve-input-validation-error-handling` branch. Codex also assisted with the initial implementation, testing and review.

One useful finding came from checking Code0’s recommendations against the existing code. It suggested adding a lock for simultaneous saves. The API already assigns competing saves the same next version ID. MongoDB accepts one insert, and the API returns HTTP 409 for the conflict. The integration test checks for one 201 and one 409. I kept that design and focused the changes on feedback users see while editing a plan.

## 9. Code0 development activities

| Activity | How Code0 helped | Independent check and outcome |
| --- | --- | --- |
| Architecture and algorithm review | Traced the React, Express and MongoDB workflow and reviewed the greedy planner. | The existing engine checks `size > 0` before downsizing and stops when the budget is met. Both safeguards were retained. |
| Backend validation | Edited `server/validate.js` and `server/app.js` to identify the invalid field and explain the problem. | Verified that invalid inputs and duplicate resource names are rejected, and confirmed that all existing automated tests pass after the validation improvements.|
| Resource editor | Added inline feedback for resource names, CPU, memory and hours in `Editor.jsx` and updated the Apply button logic. | The server rules provide the reference limits of 0–100% utilization and 0–730 hours. The editor changes target those same limits. |
| Resource count | Updated `Inventory.jsx` to show the current count against the 100-resource limit. | The original editor already disabled additions at 100, and the API rejected larger plans. The change makes the limit visible. |
| API error feedback | Updated `common.jsx` and `main.jsx` to carry field information from the API to the interface. | The original client displayed only a message. The revised handling also uses the field when available. |

### Verification results

I ran the following checks on Windows with MongoDB Community Server running locally and the MongoDB Node.js driver updated to 7.10.1.

| Check | Result |
| --- | --- |
| `npm audit` | 0 vulnerabilities reported |
| `npm test` | 6 passed, 0 failed, 0 skipped |
| `npm run build` | Vite production build succeeded |
| `npm start` | Dashboard loaded at http://127.0.0.1:3000 |

The integration test verified database initialization, API validation, server-side cost calculations, concurrent saves and plan history. The other five tests covered recommendations, memory limits, idle and paused resources, invalid input, duplicate names and budget feasibility.

The dashboard showed the sample estimate falling from **$1,206.60 to $1,089.80**. That saves **$116.80 per month** in the simulation and leaves $10.20 of the $1,100 budget. The three remaining suggestions would save another $156.20 if applied.

For a manual editor check, try a duplicate name, CPU of 101%, memory of −1% and 731 hours. Confirm each invalid value displays a specific message and blocks applying the draft. Correct the values, save the plan and reload to check persistence.
