# Parts 1–10 walkthrough

Use this guide to run EasyFitTrack, check the foundation and follow the code for a single request. Part 1 provides the demo shell, health endpoints and local database lifecycle. Part 2 adds sign-in, synthetic registration, session protection and workspace checks. Part 3 adds fitness preferences and an optional trainer profile. Part 4 connects gyms, plans and reviews. Part 5 lets visitors search verified gyms and inspect plans. Part 6 covers membership requests, owner decisions, payments and access dates. Part 7 adds the personal exercise library, set editor and workout history. Part 8 adds daily nutrition, manual targets and a weight chart. Part 9 connects verified gym vacancies to trainer applications. Part 10 exercises the connected demo and checks reset behaviour.

## Start the app

Open a terminal at the repository root, the `EasyFitz` folder containing the root `package.json`. Use Node 24.7 or newer and npm 11. On a fresh checkout, or after the lockfile changes, run `npm ci` once. Then use the development command below.

```sh
npm run dev:demo
```

Leave that terminal open. The demo command overrides external MongoDB settings for this process only. The combined launcher starts Vite and Express on available local ports, starting at 5173 and 3001 respectively. It keeps the proxy and the permitted browser origin aligned. Use the **Local** URL it prints and substitute the actual ports in the links below. Express then starts a disposable local MongoDB replica set. The first run downloads the database binary if it is missing. When you see `MongoDB connected (demo)`, open the frontend at the printed URL. Press Ctrl+C in the server terminal to stop both services. The web app reloads when frontend files change. With the combined command, restart it after editing API source.

### Run the servers separately

This is useful when you want separate logs or automatic API restarts. Use two terminals at the repository root and stop the combined command first so the ports are available.

```sh
# Terminal 1 · Express and MongoDB
npm run dev -w @easyfittrack/api
```

```sh
# Terminal 2 · React and Vite
npm run dev -w @easyfittrack/web
```

The separate API command reads the root `.env`. On macOS, prefix it with `DATABASE_MODE=demo MONGODB_URI=` to explicitly use the synthetic demo. The browser still uses port 5173. The API workspace uses `tsx watch` to restart Express after API edits. In demo mode, each API restart recreates the disposable database. MongoDB is managed by Express, so there is no third command to run.

To see how the compiled app is served, stop the development servers, run `npm run build`, then run `npm start` and open [port 3001](http://127.0.0.1:3001/). In this mode Express serves the built React pages and the API from the same address.

## What to check

| Check | Expected result |
| --- | --- |
| [Frontend home](http://127.0.0.1:5173/) | EasyFitTrack start page with Member, Trainer, Gym owner and Admin cards. |
| Theme and layout | Switch the theme, reload and confirm it stays selected. Narrow the window to see the mobile layout. Use Tab and Enter to open a card. |
| [Member sign-in](http://127.0.0.1:5173/workspaces/member) | Choose any demo email and enter its password from the private sheet. Refresh the URL and use **All workspaces** to return. The other three cards follow the same pattern. |
| [Backend liveness](http://127.0.0.1:3001/health/live) | HTTP 200 with `{"status":"live"}`. Express is accepting requests. |
| [Backend readiness](http://127.0.0.1:3001/health/ready) | HTTP 200 with `{"status":"ready"}` once MongoDB responds. HTTP 503 with `{"status":"unavailable"}` during startup or a database outage. |
| [Readiness through Vite](http://127.0.0.1:5173/health/ready) | The same readiness response. The frontend footer says **System online** when both health checks pass. |
| [Unknown API route](http://127.0.0.1:3001/api/v1/missing) | HTTP 404 with a JSON `NOT_FOUND` error and a request ID. Unknown API paths get an API error instead of the React page. |

In development, a 404 at the backend root on port 3001 is expected. Use a health endpoint to check that server. If the page loads but says **API offline**, check the port 3001 terminal and liveness endpoint. If it says **Database offline** while liveness is healthy, check the backend terminal for the MongoDB download or retry message. Use **Retry** in the footer to refresh the status. If a terminal reports that a port is in use, `lsof -nP -iTCP:5173 -iTCP:3001 -sTCP:LISTEN` shows whether a copy is already running.

Developer Tools → **Network** shows the browser's `/health/live` and `/health/ready` requests. In a separate terminal, `npm run typecheck` checks all workspaces and the browser tests, `npm test` tests the API and real database transactions, and `npm run test:e2e` builds the app and tests it in local Google Chrome.

## Check Part 2 in a browser

1. Stop the existing combined server with Ctrl+C before restarting `npm run dev:demo`. An older API can still show **System online** while `/api/v1/auth/me` returns 404. An updated API returns 401 when signed out.
2. Choose **Trainer** and select trainer1. Find the matching row in `private/demo-logins.csv` locally. Keep that file and all credentials private. After sign-in the trainer and member links show the same name. Refresh each. Sign out and open [the trainer page](http://127.0.0.1:5173/account/trainer) directly. Expect a sign-in prompt.
3. Choose **Sign in → Create account**. Enter a fictional name, a unique address like `sample@example.test` and a fresh demo password of 12–128 characters. Sign in after registration. Try [Admin](http://127.0.0.1:5173/account/admin). The API should deny access. A reviewer can open Admin but has no member view.
4. Sign in as owner1. The owner screen shows Lime Yard and its public listing.
5. Restarting the local API restores the 15 accounts, clears new registrations and ends sessions. Use the same private sheet. If a rate limit appears, wait one minute. For an origin error, use the exact 127.0.0.1 address in the startup instructions.

### Follow a sign-in

The form requests a CSRF token and submits the email and password to Express. Express checks the origin, token, rate limits and input, verifies the password hash and rotates the session ID. MongoDB holds the session. React asks the server again when opening a workspace. The server checks the current account and grants before responding. Signing out destroys that session.

In Developer Tools → Network, look for the status codes on `GET /api/v1/auth/csrf` (200), `POST /api/v1/auth/login` (200), `GET /api/v1/auth/workspaces/trainer` (200) and `POST /api/v1/auth/logout` (204). Keep headers, bodies, cookies and network exports out of evidence.

## Check Part 3 in a browser

1. Restart the API if it was running before this update. On the [registration page](http://127.0.0.1:5173/register), choose **Train** and register a fictional account. Sign in with the same credentials. The first sign-in opens the fitness form. **Coach** starts with professional details instead.
2. Select two goals, choose one primary goal and pick your experience. Continue to **Home → No gym needed**. No location fields should appear. Optionally choose equipment and save. Refresh and confirm the summary remains.
3. Edit the fitness profile. Choose **Find a gym**, enter a fictional locality and a whole distance from 1 to 100 km, then save. Switch to **Already a member** or **No gym needed** and save again. Reopen the form and check that the area and distance have cleared. The directory can apply a saved area while the preference is active.
4. Select **Create trainer profile**. Enter a coaching summary, years of experience (zero is allowed), specializations and interest in gym work. Save, switch to Member and back to Trainer. Each view has its own edit action. The account stays the same.
5. Try trainer1 to check that editing a verified profile preserves its verification. A new trainer starts unverified. Owners can access their personal settings from the Member view. Reviewers have no personal views.

### Trace a profile change

The browser checks form data against the shared Zod schema. The API validates it again, gets the user ID from the session and stores fitness settings on that user. Trainer details live in a separate collection with one record per user. The server checks for this record before returning the Trainer view.

Look for `GET /api/v1/me/profile` or `GET /api/v1/me/trainer` (200, initially null), `PATCH /api/v1/me/profile` (200) and `PUT /api/v1/me/trainer` (201 on creation, 200 on edit). A 404 on profile reads can mean an older API is running. A 401 means sign in again. Review the form values for a 422. Keep personal data and request details out of screenshots.

## Check Part 4 in a browser

1. If the earlier combined server is running, stop it with Ctrl+C before starting `npm run dev:demo` in the project root. This resets the disposable database. [The gym collection](http://127.0.0.1:5173/api/v1/gyms) should show Lime Yard and Summit Loop.
2. Sign in as owner2. Switch between Summit Loop and Cedar Steps. Check each gym’s area, price and status. Cedar Steps is locked while pending.
3. Use owner3 to open Riverline Studio. Choose **Request verification**, provide a fictional reference such as `DEMO-RIVER-42` or alternative site-check notes and submit. Use a private window for a separate reviewer session.
4. As admin1, open Riverline Studio from the pending queue. Reject with a reason and confirm. As owner3, refresh gyms, read the feedback, correct the details and submit again. Refresh the admin queue, approve the correction and confirm.
5. Refresh the owner view and follow **View public listing**. Open the same link signed out. Edit the private draft and compare it with the published listing. The last approved revision stays online until the next approval.
6. For a new gym, select **Run a gym** at signup or **Register a gym** from a personal workspace. Create the draft, add a plan and submit it. Prices are entered in rupees and saved as integer paise.

### Trace a verification

The server creates a private gym and an owner grant in one transaction. Every owner request checks the grant for that gym. A submission freezes the current draft and plans in a private review record. The reviewer decision and gym status are updated together. A stale decision returns 409. Refresh before retrying. A public read returns only the published fields. The [API contract](api-contract.md) lists the paths and accepted fields.

## Check Part 5 in a browser

1. Open [Find gyms](http://127.0.0.1:5173/gyms) from Home. With fresh data, only Lime Yard and Summit Loop appear. Enter **lime**, **north** and **1199.99**. Expect no results. Change the maximum to **1200**. Lime Yard now qualifies.
2. Open **View plans**. Check the 30-day plan and choose **Back to results**. Refresh to verify that the filters survive. **Clear filters** restores all approved gyms.
3. Save **North Park** and **8 km** under **Find a gym** in the fitness profile. In the member or trainer workspace choose **Find gyms → Use saved area**. The area appears in the search URL. **Edit preference** opens step two of the fitness form. Save a different distance and reopen the directory. Only the area affects the results.
4. Search for **Riverline** before, during and after the Part 4 approval steps. Repeat **Search** after each change. The first approval makes the West Park listing visible. Private changes stay hidden until approved.

### Trace a gym search

In the browser’s Network panel, inspect [a filtered collection](http://127.0.0.1:5173/api/v1/gyms?area=north&maxPricePaise=120000). The browser converts rupees to integer paise. Express validates the query, then MongoDB filters the published fields before pagination. The directory follows the cursor and displays the cheapest approved plan per gym. Opening a card fetches the approved details by ID. A 422 means the filters failed validation. Clear them and retry. If a running server rejects all new filters, restart the combined development process after saving any demo evidence you need.

## Check Part 6 in a browser

Use two separate browser sessions so the owner and member have different cookies. Start from a fresh disposable demo. External mode skips all roster imports.

1. Sign in as member1. Select **Find gyms → Lime Yard → Request membership → Send request**. The new entry appears in **My memberships** with no access.
2. Sign in as owner1 in a private window. Choose **Memberships → Requested** and approve Vani Jain. Refresh the member’s history to see **Awaiting payment**. Rejection instead preserves a historical entry and allows a new request.
3. Filter the owner queue by **Awaiting payment**. Choose **Record payment**, select a method and enter 1199.99. Check that the API rejects this amount. Enter 1200 and confirm. Only use fictional payment data. Refresh the member history and verify the payment method and exclusive end date in IST.
4. Sign in as member4 to see two independent active gyms or trainer1 to see a personal membership. Switch between gyms as owner2 to check queue isolation. Inspect member5’s expired history and follow **View current plans** to request a new term.
5. For a trial, add a three-day ₹0 plan as owner1. Resubmit the gym and approve it with admin2. As member5, request the free trial from the approved listing. Approve that request as owner1. The trial begins immediately without payment. A second trial at that gym is blocked after use.

### Trace a membership

The public listing sends the plan ID and revision. The API copies the published terms into the request and gets the user from the session. A unique index prevents two open records for one person at one gym. The owner must have an active grant for the selected gym. The payment form reuses its payment ID on retry. The API confirms the exact amount and sets the dates in one conditional write. Access ends at the exclusive end instant even before another request closes the record.

An unexpected 404 on the entire membership list can indicate an older server. A 409 after a retry means the client should refresh and check the latest record before acting. If a fresh start shows no demo users, check that the server says **MongoDB connected (demo)**. Keep the environment file private.

## Check Part 7 in a browser

1. In the disposable demo sign in as trainer2 or member1. Choose **My workouts → Log workout**. Use fictional numbers and a completed time in IST. No gym membership is needed.
2. Type **Squat** into the exercise library. Add a set with 12 reps and leave kg blank. Choose **Add set** to copy the row, then change the copy to 8 reps at 12.5 kg. The × button removes one row. **Remove** deletes that exercise from the draft.
3. Choose **Add exercise** and type **Plank**. Press Enter when only one result remains. Enter 45 seconds and save. Check the date and three sets after a refresh. **Cancel** only discards the draft.
4. If using trainer2, switch to **Member → My workouts**. The same session should appear. In another private window sign in as member1 and verify that trainer2’s workout is absent. History shows five workouts per page in descending order of completion time.

### Trace a workout save

The editor reads `GET /api/v1/exercises` once per draft and searches the returned list in memory. It sends exercise IDs, measurements and the completion time to `POST /api/v1/me/workouts`. The API validates the sets, identifies the account from the server session and copies trusted names and tracking types into the saved workout. History loads through `GET /api/v1/me/workouts`. A history cursor is valid only for the signed-in account.

When a connection fails, retry the same draft to reuse the save key. If the first save reached the server, the matching retry returns that entry. A 409 means different details were already saved with that key. Check history before entering another workout. Demo activity clears on server restart.

## Check Part 8 in a browser

1. Sign in as trainer2 without joining a gym. Use fictional data. Open **My nutrition → Set targets**. Fill in all four values. Editing these targets changes the comparison for every day.
2. Choose a past day, select **Add food**, search for rice and save one serving at lunch. Repeat with boiled lentils. One serving of each totals 435.08 kcal. Check the source link on each entry. Choose another day to see its own totals.
3. Try whole milk. Its unit selector includes mL and L. Rice has no volume option. The preview changes as you enter the quantity.
4. Open **Weight history**. Log two or more different dates. Select an earlier row with the keyboard to highlight the matching chart point. Refresh, switch to Member and reopen both screens. The data follows your login. Another account cannot read it.
5. If an entry appears missing, check the selected India date and the response to `GET /api/v1/me/nutrition?date=YYYY-MM-DD`. Inspect the saved quantity and unit. A 422 can mean an unsupported unit or a future timestamp. If a save loses its response, retry the same draft. A new draft has a new key.

### Food data and calculations

The [catalogue](../apps/api/src/modules/nutrition/foods.ts) is a local extract from [USDA FoodData Central, SR Legacy, April 2018](https://fdc.nal.usda.gov/download-datasets/). Each ID matches a food and preparation in `food.csv`. In `food_nutrient.csv`, nutrient IDs 1008, 1003, 1005 and 1004 give kcal, protein, carbohydrates and fat per 100 g. The serving amounts come from `food_portion.csv`. Values describe the stated preparation. A recipe with oil or other ingredients will differ.

[Whole milk, FDC 171265](https://fdc.nal.usda.gov/food-details/171265/nutrients) has a 30.5 g fluid-ounce portion. [NIST Handbook 44, Appendix C](https://www.nist.gov/system/files/documents/2026/12/08/appc-27-HB44-20261202.pdf#page=16) gives 29.57353 mL per US fluid ounce. The app applies that ratio only to this milk. The browser previews the portion and the API independently computes and stores the result from the food ID, amount and unit. It adds the unrounded values before display. Unknown nutrients stay unknown. The app makes no external request for calculations.

## Check Part 9 in a browser

1. Sign in as owner2. Select **Hiring → New vacancy**. Enter a job title, description and eligibility rule for Summit Loop. Publish it. A new vacancy immediately appears on the board. Switch gyms to confirm Cedar Steps cannot recruit.
2. Use a separate browser session for trainer2. Under **Trainer jobs**, search by area, title or gym. The Strength Coach vacancy requires verification. Apply to Floor Trainer with an optional message. The application moves to **My applications**.
3. As owner2, choose Summit Loop, refresh hiring and filter by Floor Trainer. Compare the seeded applicant with the new applicant. Shortlist the new one. Refresh applications as trainer2 to see the change. Acceptance and rejection are final and require confirmation.
4. If the board or queue looks stale, use its refresh control. Inspect `GET /api/v1/vacancies`, `GET /api/v1/me/applications` and the [gym-specific endpoints](api-contract.md#hiring--implemented--j6) in separate sessions. A 409 usually means the application already exists or a decision changed. A 403 can indicate an unverified gym or missing trainer credentials.

## Check Part 10 in a browser

Use the [connected Playwright test](../tests/e2e/journeys.spec.ts) to rehearse the competition demo on a separate local server. From the root with dependencies and Chrome installed, run the following commands. Leave port 3017 available. No changes to the private environment file are needed.

```sh
npm run typecheck
npm test
npm run test:e2e
```

To replay only the linked browser journey with a visible window, run `npm run test:e2e -- tests/e2e/journeys.spec.ts --headed`. Each test step names a journey. Use the first failing step, the session’s role and the [API contract](api-contract.md) to locate the fault. Keep local failure reports private.

| Step | Check |
| --- | --- |
| J1 | A new member chooses home training and saves a workout, weight, daily targets and a meal before joining a gym. |
| J2 | A separate new owner submits Willow Lane Fitness and a paid plan. The private listing cannot recruit and is absent from area search. |
| J3 | An independent reviewer verifies the submission. The owner refreshes and gains hiring controls. |
| J4 | The member finds the approved plan by area. Only the intended gym receives the request. |
| J5 | Approval leaves the member awaiting payment. Recording full cash payment activates access with dates. |
| J6 | The member creates a trainer profile and applies at that same gym. The owner accepts. The applicant sees the decision, switches back to Member and reopens the membership and all personal logs. |

The [reset test](../apps/api/tests/demo.test.ts) uses its own temporary credentials and disposable replicas. It checks that reimport retains edits and restarting restores the initial records, with new dates and no old sessions. It never drops an external database. [Known limits and remaining review](product/mvp-scope.md#stage-3-freeze)

## Stage 4 access checks

Run `npm run test:e2e -- tests/e2e/access.spec.ts` to check a shared browser. In two tabs of one browser profile, signing in under another demo account replaces the session. When you return to the first workspace, it rechecks identity. Its earlier responses must not restore the previous account. Use separate browser profiles when demonstrating simultaneous roles.

The API checks current gym access before each owner operation. A changed gym list on refocus clears the old owner panel. If the selected gym is unavailable, choose another authorized gym. The [browser test](../tests/e2e/access.spec.ts) simulates the server’s changed list. The [database test](../apps/api/tests/gyms.test.ts) disables one of two grants on a disposable replica. No real credentials or manual database edits are needed. See the [regression results](../evidence/04-test/README.md#eft-034--stage-4-release-tests).

## Stage 5 review checks

1. Open the same demo origin in two windows of one browser profile. Sign in as member1, open **Weight history** and select **Log weight**. Sign out in the other window. Chrome should clear the first form without needing a click. Each window obtains its next identity from the API. A fresh sign-in can discard unsaved drafts in other windows. Use separate browser profiles for different people.
2. Sign in again. Press Tab from the top of the dashboard and use **Skip to Profile**. Open **My nutrition** with Enter and press Tab. Focus should reach the log date. The browser title identifies the active section. Test registration in both themes with a blank form.
3. At a width of 320 pixels, check that the trainer icon sits inside **Create trainer profile**. The mobile positioning rule in [styles.css](../apps/web/src/styles.css) belongs to the home cards. The border color for editable controls comes from the shared theme variable `--control`.

For an unexpected session change, check the status of the workspace request in the Network panel. The [client](../apps/web/src/features/auth/client.ts) discards an older response when a newer check starts. A missing session returns 401. An unavailable workspace returns 403. Keep request headers private. [Review evidence and limits](../evidence/05-review/README.md)


## Follow one request through the code

1. The root `package.json` maps `npm run dev` to [scripts/dev.mjs](../scripts/dev.mjs), which starts Vite and launches the Express process.
2. Vite serves [index.html](../apps/web/index.html). That loads [main.tsx](../apps/web/src/main.tsx), where React mounts and React Router chooses the home, sign-in or account screen.
3. The footer in [Connection.tsx](../apps/web/src/app/Connection.tsx) fetches `/health/live` and `/health/ready`. [vite.config.ts](../apps/web/vite.config.ts) forwards those paths to Express without changing the browser's address.
4. [server.ts](../apps/api/src/server.ts) loads the server configuration and listens on port 3001. [app.ts](../apps/api/src/app.ts) defines the routes and the JSON response. For readiness it calls [connection.ts](../apps/api/src/db/connection.ts), which pings MongoDB through Mongoose.
5. The browser reads the JSON and updates the footer. Clicking a role card takes a different path. React Router opens a sign-in form or a workspace. Express checks the session for each protected view.

## Repository map

### Root, scripts and browser tests

| File | Role |
| --- | --- |
| [package.json](../package.json) | Declares the npm workspaces and shared commands. |
| [package-lock.json](../package-lock.json) | Records exact dependency versions for `npm ci`. npm updates it when dependencies change. |
| [tsconfig.base.json](../tsconfig.base.json) | Shared strict TypeScript settings inherited by the web and API workspaces. |
| [tests/tsconfig.json](../tests/tsconfig.json) | Adds browser checks and the Playwright configuration to strict type checking. |
| [tests/e2e/steps.ts](../tests/e2e/steps.ts) | Shared fictional registration, validated test account loading, sign-in and trainer setup. |
| [tests/e2e/journeys.spec.ts](../tests/e2e/journeys.spec.ts) | Links J1–J6 through one fresh account, one new gym and independent browser sessions. |
| [scripts/dev.mjs](../scripts/dev.mjs) | Chooses available ports for Vite and Express, passes the frontend port to Express and coordinates shutdown. |
| [playwright.config.ts](../playwright.config.ts) | Directs Playwright to Chrome and starts an isolated compiled app on port 3017. |
| [tests/e2e/foundation.spec.ts](../tests/e2e/foundation.spec.ts) | Browser checks for theme persistence, keyboard use, mobile sign-in screens, roster IDs and service failure recovery. |
| [tests/e2e/identity.spec.ts](../tests/e2e/identity.spec.ts) | All 15 browser sign-ins, registration, session persistence, admin denial and logout. |
| [tests/e2e/access.spec.ts](../tests/e2e/access.spec.ts) | Shared browser sessions, delayed responses and clearing an unavailable gym’s applicants. |
| [tests/e2e/review.spec.ts](../tests/e2e/review.spec.ts) | Keyboard and field checks in both themes, mobile icon positioning, shared logout and loss of the reviewer session. |
| [tests/e2e/profiles.spec.ts](../tests/e2e/profiles.spec.ts) | Onboarding, switching, mobile workout entry, cancellation and lost-response retries. |
| [packages/profiles/package.json](../packages/profiles/package.json) | Declares the shared TypeScript workspace and Zod dependency. |
| [packages/profiles/index.ts](../packages/profiles/index.ts) | Fitness and trainer options, TypeScript types and validation rules used by both apps. |
| [packages/profiles/nutrition.ts](../packages/profiles/nutrition.ts) | Shared input schemas, food units, portion calculations and daily totals. |
| [packages/profiles/recruitment.ts](../packages/profiles/recruitment.ts) | Shared vacancy, message and decision validation and response types. |
| [packages/profiles/workouts.ts](../packages/profiles/workouts.ts) | Stable exercise catalogue, measurement rules and shared workout types. |
| [packages/profiles/gyms.ts](../packages/profiles/gyms.ts) | Gym, plan and review input rules and response types. |
| [tests/e2e/gyms.spec.ts](../tests/e2e/gyms.spec.ts) | Owner registration, mobile switching, correction, independent approval, discovery, price filters and retry. |
| [.env.example](../.env.example) | Public template for the API’s MongoDB mode and connection string. |
| [.gitignore](../.gitignore) | Excludes installed packages, build output, local credentials and generated test results from Git. |
| [README.md](../README.md) | Project introduction, run commands, troubleshooting and links. |
| [AGENTS.md](../AGENTS.md) | Project instructions for Codex sessions and repository work. |
| [GOALS.md](../GOALS.md) | Product purpose, competition success criteria and constraints. |
| [PLANS.md](../PLANS.md) | Current milestone, next decision and dated build calendar. |
| [BACKLOG.md](../BACKLOG.md) | Open questions, deferred work and risks. |
| [CHANGELOG.md](../CHANGELOG.md) | Record of what changed across milestones. |

### Frontend · `apps/web/`

| File | Role |
| --- | --- |
| [package.json](../apps/web/package.json) | Frontend libraries and Vite, build and type-check scripts. |
| [tsconfig.json](../apps/web/tsconfig.json) | Enables JSX and browser module resolution. TypeScript checks the source and Vite handles the bundle. |
| [vite.config.ts](../apps/web/vite.config.ts) | Configures React, Tailwind, the development host and the proxy to Express. |
| [index.html](../apps/web/index.html) | Browser HTML entry and root element React mounts into. |
| [src/main.tsx](../apps/web/src/main.tsx) | React startup, routes, home page, workspace cards, session-aware navigation, page shell and saved theme preference. |
| [src/features/auth/roles.ts](../apps/web/src/features/auth/roles.ts) | Shared workspace labels, descriptions and demo counts. Keeping these outside React component exports avoids the Fast Refresh conflict. |
| [src/features/auth/Account.tsx](../apps/web/src/features/auth/Account.tsx) | Role email choices, registration and sign-in forms, account view and sign-out action. |
| [src/features/auth/client.ts](../apps/web/src/features/auth/client.ts) | Fetch calls, session tokens, focus checks that cancel older requests and user-facing errors. |
| [src/features/nutrition/LogForm.tsx](../apps/web/src/features/nutrition/LogForm.tsx) | India time, protected writes and per-draft retries. |
| [src/features/nutrition/Nutrition.tsx](../apps/web/src/features/nutrition/Nutrition.tsx) | Target editor, food selection, portion preview and day log. |
| [src/features/nutrition/Progress.tsx](../apps/web/src/features/nutrition/Progress.tsx) | Measurement entry, chart selection and paginated table. |
| [src/features/nutrition/nutrition.css](../apps/web/src/features/nutrition/nutrition.css) | Responsive nutrition cards, food picker and chart styles. |
| [Recruitment.tsx](../apps/web/src/features/recruitment/Recruitment.tsx) | Trainer job board, applications, owner publishing and candidate decisions. |
| [recruitment.css](../apps/web/src/features/recruitment/recruitment.css) | Responsive job cards, status, search and filters. |
| [src/features/workouts/Workouts.tsx](../apps/web/src/features/workouts/Workouts.tsx) | Search, quick logging, set editing, safe save retries and paged history. |
| [src/features/workouts/workouts.css](../apps/web/src/features/workouts/workouts.css) | Responsive exercise picker, set grid and history layout. |
| [src/features/profiles/Forms.tsx](../apps/web/src/features/profiles/Forms.tsx) | Two-step fitness form, professional form and selectable options using React Hook Form. |
| [src/features/profiles/ProfilePanel.tsx](../apps/web/src/features/profiles/ProfilePanel.tsx) | Loads and saves profile data, shows summaries and opens the trainer workspace after creation. |
| [src/features/profiles/profiles.css](../apps/web/src/features/profiles/profiles.css) | Responsive profile cards, selection states, focus indicators and workspace navigation. |
| [src/features/gyms/Directory.tsx](../apps/web/src/features/gyms/Directory.tsx) | Search form, saved-area action, result count, empty state and links to approved plans. |
| [src/features/gyms/directory.css](../apps/web/src/features/gyms/directory.css) | Home discovery link, responsive filters, preferences and gym cards. |
| [src/features/gyms/resources.tsx](../apps/web/src/features/gyms/resources.tsx) | Shared fetching, cancellation, cursor handling, retry control and INR formatting. |
| [src/features/gyms/ActionForm.tsx](../apps/web/src/features/gyms/ActionForm.tsx) | Shared authenticated submission, cancellation and error handling for gym and membership forms. |
| [src/features/memberships/Memberships.tsx](../apps/web/src/features/memberships/Memberships.tsx) | Plan requests, personal history, gym queue, decisions, payments and expiry refresh. |
| [src/features/memberships/memberships.css](../apps/web/src/features/memberships/memberships.css) | Responsive memberships, status text, management tabs and actions. |
| [src/features/gyms/Business.tsx](../apps/web/src/features/gyms/Business.tsx) | Owner forms, gym selection, review queue, approval and public gym page. |
| [src/features/gyms/business.css](../apps/web/src/features/gyms/business.css) | Responsive workspace controls, plan prices and status labels. |
| [src/styles.css](../apps/web/src/styles.css) | Tailwind import, font setup, theme colors, layout, breakpoints and focus styles. |
| [src/app/Connection.tsx](../apps/web/src/app/Connection.tsx) | Polls health endpoints, labels failures and handles retry. |
| [src/app/Icon.tsx](../apps/web/src/app/Icon.tsx) | Shared icons for roles, theme, navigation and retry. |
| [public/mark.svg](../apps/web/public/mark.svg) | Brand graphic and browser favicon. |
| [public/sprint.jpg](../apps/web/public/sprint.jpg) | Main banner artwork served with the app. |

### Backend · `apps/api/`

| File | Role |
| --- | --- |
| [package.json](../apps/api/package.json) | Express, Mongoose and Zod dependencies, development watch mode and test scripts. |
| [tsconfig.json](../apps/api/tsconfig.json) | Common API TypeScript config covering source and tests. |
| [tsconfig.build.json](../apps/api/tsconfig.build.json) | Compiles `src/` to `dist/` for `npm start`. |
| [src/server.ts](../apps/api/src/server.ts) | Starts Express, connects MongoDB, schedules startup retry and shuts down services. |
| [src/app.ts](../apps/api/src/app.ts) | Builds the Express app with health routes, API 404 handling and optional delivery of the compiled frontend. API tests use the same app factory. |
| [src/config/env.ts](../apps/api/src/config/env.ts) | Reads private database settings from the optional root `.env`, applies shell overrides, and validates settings with Zod. Tests skip the file. |
| [src/db/connection.ts](../apps/api/src/db/connection.ts) | Opens a Mongoose connection, pings the database for readiness and closes the connection. |
| [src/db/local-demo.ts](../apps/api/src/db/local-demo.ts) | Starts the disposable single-member MongoDB 8.2.11 replica set. |
| [src/db/demo.ts](../apps/api/src/db/demo.ts) | Validates roster entries, creates or reuses local passwords and imports identities with reviewer audit events. |
| [src/middleware/security.ts](../apps/api/src/middleware/security.ts) | Session cookies, MongoDB store, origin checks, CSRF, expiry, revocation and attempt limits. |
| [src/modules/identity/models.ts](../apps/api/src/modules/identity/models.ts) | Personal preferences, trainer, user, gym access and audit schemas, session expiry index and access changes. |
| [src/modules/identity/password.ts](../apps/api/src/modules/identity/password.ts) | Derives and compares salted Argon2id hashes. |
| [src/modules/identity/access.ts](../apps/api/src/modules/identity/access.ts) | Builds the safe user response and checks owner grants and reviewer identity. |
| [src/modules/identity/routes.ts](../apps/api/src/modules/identity/routes.ts) | Express endpoints and strict request validation for authentication. |
| [src/modules/profiles/routes.ts](../apps/api/src/modules/profiles/routes.ts) | Protected reads, partial fitness updates and trainer creation or edits. |
| [src/modules/gyms/models.ts](../apps/api/src/modules/gyms/models.ts) | Draft and published listings, embedded plans, review snapshots and unique indexes. |
| [src/modules/gyms/routes.ts](../apps/api/src/modules/gyms/routes.ts) | Checks ownership and reviewer permissions, applies revision checks and searches approved listings. |
| [src/modules/memberships/model.ts](../apps/api/src/modules/memberships/model.ts) | Request snapshot, uniqueness indexes, offline payments, term calculations and the access check. |
| [src/modules/memberships/routes.ts](../apps/api/src/modules/memberships/routes.ts) | Five scoped APIs for requests, lists, decisions and payment retries. |
| [src/modules/personal.ts](../apps/api/src/modules/personal.ts) | Shared personal access guard and list query validation. |
| [src/modules/nutrition/foods.ts](../apps/api/src/modules/nutrition/foods.ts) | Verified USDA food and portion data. |
| [src/modules/nutrition/model.ts](../apps/api/src/modules/nutrition/model.ts) | Schemas and indexes for meals, current targets and weights. |
| [src/modules/nutrition/routes.ts](../apps/api/src/modules/nutrition/routes.ts) | Six personal routes, account isolation, retries and India date boundaries. |
| [recruitment/models.ts](../apps/api/src/modules/recruitment/models.ts) | Vacancy and application schemas, uniqueness and professional snapshots. |
| [recruitment/routes.ts](../apps/api/src/modules/recruitment/routes.ts) | Signed-in job board, trainer eligibility and owner-scoped decisions. |
| [recruitment.test.ts](../apps/api/tests/recruitment.test.ts) | Duplicate submissions, grant changes, publication and competing decisions. |
| [src/modules/workouts/model.ts](../apps/api/src/modules/workouts/model.ts) | Embedded exercise snapshots, account and time index, and unique save keys per account. |
| [src/modules/workouts/routes.ts](../apps/api/src/modules/workouts/routes.ts) | Catalogue, workout creation, access checks and newest-first history. |
| [tests/nutrition.test.ts](../apps/api/tests/nutrition.test.ts) | Privacy, validation, units, daily cutoffs and pagination. |
| [tests/workouts.test.ts](../apps/api/tests/workouts.test.ts) | Mixed sets, invalid values, privacy, expiry, retries and stable pagination. |
| [tests/memberships.test.ts](../apps/api/tests/memberships.test.ts) | Controlled clock, trial, concurrency, price snapshot, expiry, authorization and repeat import checks. |
| [tests/gyms.test.ts](../apps/api/tests/gyms.test.ts) | Database tests for revoked grants, signed-in reads, isolation, retries, review races, publication privacy, price thresholds and pagination. |
| [tests/identity.test.ts](../apps/api/tests/identity.test.ts) | Exercises real authentication, session expiry, invalid requests, cross-gym fixtures and profile privacy. |
| [tests/demo.test.ts](../apps/api/tests/demo.test.ts) | Checks repeat import and clean local restart with a private temporary sheet and separate databases. |
| [tests/foundation.test.ts](../apps/api/tests/foundation.test.ts) | Tests config validation, health responses, route fallback, transaction commit and rollback, and database shutdown. |

### Product and engineering docs · `docs/`

| File | Role |
| --- | --- |
| [foundation-walkthrough.md](foundation-walkthrough.md) | This run guide and file map. |
| [backend-architecture.md](backend-architecture.md) | Approved system shape, permissions, MongoDB relationships and backend conventions. |
| [api-contract.md](api-contract.md) | All 43 Stage 3 routes, access requirements, inputs and expected responses. |
| [implementation-plan.md](implementation-plan.md) | Ten parts with feature order, acceptance checks and effort estimates. |
| [landing-dashboard-plan.md](landing-dashboard-plan.md) | Proposed public landing page, signed-in sidebar, role layouts and eight UI checkpoints. |
| [LandingPage.tsx](../apps/web/src/features/landing/LandingPage.tsx), [DashboardLayout.tsx](../apps/web/src/features/dashboard/DashboardLayout.tsx), [navigation.ts](../apps/web/src/features/dashboard/navigation.ts) | Public role benefits and signup choices, shared workspace shell and route-aware sidebar. |
| [technology-options.md](technology-options.md) | Technology choices and options still under review. |
| [decisions/0001-mern-typescript.md](decisions/0001-mern-typescript.md) | Why the project uses MERN and TypeScript. |
| [decisions/0002-frontend.md](decisions/0002-frontend.md) | Why the project uses React, Vite, Tailwind CSS and the chosen frontend libraries. |
| [demo/README.md](demo/README.md) | Demo personas, sample gym scenarios and provisioning plan. |
| [demo/roster.json](demo/roster.json) | Fictional IDs, gyms, plans, memberships and hiring records. The browser test uses account IDs from here. |
| [product/product-vision.md](product/product-vision.md) | Intended users, problems and product boundaries. |
| [product/mvp-scope.md](product/mvp-scope.md) | Minimum competition release and optional features. |
| [product/requirements.md](product/requirements.md) | Numbered product requirements. |
| [product/user-roles.md](product/user-roles.md) | Permissions and access boundaries for each role. |
| [product/user-journeys.md](product/user-journeys.md) | Six sample end-to-end flows with expected results and failure cases. |

### Competition records · `evidence/`

| File | Role |
| --- | --- |
| [README.md](../evidence/README.md) | Evidence collection instructions. |
| [evidence-index.md](../evidence/evidence-index.md) | Finds records by stage and task ID. |
| [development-log.md](../evidence/development-log.md) | Work history, commands, decisions and verification. |
| [capabilities-used.md](../evidence/capabilities-used.md) | Tools used and what they produced. |
| [model-usage.md](../evidence/model-usage.md) | Model recommendations and verified model usage where available. |
| [competition-scorecard.md](../evidence/competition-scorecard.md) | Remaining gaps against the submission criteria. |
| [01-understand/discovery.md](../evidence/01-understand/discovery.md) | Discovery decisions and product scope history. |
| [02-plan/approval.md](../evidence/02-plan/approval.md) | Initial scope and planning approvals. |
| [03-build/README.md](../evidence/03-build/README.md) | Parts 1–10 build record and captured previews. |
| [Desktop](../evidence/03-build/EFT-016-desktop.png), [light](../evidence/03-build/EFT-016-light.png) and [mobile](../evidence/03-build/EFT-016-mobile.png) PNG files | Reference screenshots captured in Chrome. |
| [Sign-in](../evidence/03-build/EFT-017-signin.png) and [mobile account](../evidence/03-build/EFT-017-account.png) | Part 2 Chrome screenshots. |
| [Goals](../evidence/03-build/EFT-018-goals.png), [gym preferences](../evidence/03-build/EFT-018-distance.png) and [trainer view](../evidence/03-build/EFT-018-trainer.png) | Part 3 browser screenshots with fictional data. |
| [Owner](../evidence/03-build/EFT-019-owner.png), [queue](../evidence/03-build/EFT-019-queue.png) and [mobile gym](../evidence/03-build/EFT-019-mobile.png) | Part 4 captures. |
| [Directory](../evidence/03-build/EFT-021-discovery.png) and [saved area](../evidence/03-build/EFT-021-mobile.png) | Part 5 desktop and mobile captures. |
| [Owner payment](../evidence/03-build/EFT-026-payment.png) and [mobile access](../evidence/03-build/EFT-026-mobile.png) | Part 6 Chrome screenshots. |
| [Daily nutrition](../evidence/03-build/EFT-030-nutrition.png) and [weight history](../evidence/03-build/EFT-030-progress.png) | Part 8 desktop and mobile screenshots with fictional values. |
| [Owner hiring](../evidence/03-build/EFT-031-hiring.png) and [mobile application](../evidence/03-build/EFT-031-apply.png) | Part 9 screenshots with synthetic applicants. |
| [Quick log](../evidence/03-build/EFT-028-workout.png) and [mobile history](../evidence/03-build/EFT-028-mobile.png) | Part 7 screenshots with fictional activity. |
| [04-test/README.md](../evidence/04-test/README.md) | Parts 1–10 test results, failures and resolutions. |
| [Linked rehearsal](../evidence/04-test/EFT-032-journeys.png) | Accepted trainer application from the connected Chrome run. |
| [Unavailable gym](../evidence/04-test/EFT-034-revoked.png) | Synthetic owner view after a simulated grant change on focus. |
| [Keyboard focus](../evidence/05-review/EFT-036-keyboard.png), [trainer button](../evidence/05-review/EFT-036-mobile.png) | Light registration form and mobile button after Stage 5 fixes. |
| [05-review/README.md](../evidence/05-review/README.md), [06-document/README.md](../evidence/06-document/README.md), [07-ship/README.md](../evidence/07-ship/README.md), [08-automate/README.md](../evidence/08-automate/README.md) | Stage 5 findings, Stage 7 checkpoints and guidance for documentation and automation. |

### Local and generated directories

| Path | Role |
| --- | --- |
| `.git/` | Git history, branches and tracking metadata. |
| `node_modules/` | Packages installed by npm. |
| `apps/web/dist/` and `apps/api/dist/` | Browser bundle and compiled API generated by `npm run build`. Ordinary edits go into `src/`. |
| `test-results/` | Screenshots and reports generated by browser tests. Chosen reference images are copied to `evidence/03-build/`. |
| `.cache/` | Local working cache and temporary tooling files. |
| `.env` | Private API database settings at the project root. See [configuration](../README.md#configuration-and-troubleshooting). Keep out of Git and screenshots. |
| `private/demo-logins.csv` | Private local logins, reused when the disposable server restarts. Browser tests have a separate sheet under `private/browser-tests/`. Keep both out of Git and screenshots. |
