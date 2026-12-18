# EasyFitTrack

EasyFitTrack connects personal fitness tracking, gym discovery, membership management and trainer hiring. People can track workouts at home, join a gym or become a trainer without losing their history. One owner can operate multiple independent gyms and branches.

**Stage 5 · Local review complete · 13 December 2026** — Register a fictional member or sign in as one of 15 demo users. Choose fitness goals, save home or gym preferences and add an editable trainer profile to the same account. Register gyms, add membership plans and review fictional verification submissions. Visitors can compare approved plans. Members and trainers can request memberships, and gym owners can review requests and record full offline payments. Personal accounts can log workouts, food and weight at home or at the gym. Verified gyms can publish roles and review trainer applications.

**Public website · 14 December 2026** — Explore the three role guides from **Who it’s for**. Send fictional feedback from any guide or the homepage. [Try the private inbox](docs/demo/README.md#try-the-website-inbox) with a demo reviewer.

![EasyFitTrack public website](evidence/03-build/EFT-042-home.png)

[All eight stages and current part status](PLANS.md#eight-stage-status)

The [six-journey rehearsal](docs/foundation-walkthrough.md#check-part-10-in-a-browser) follows a new home exerciser through a paid membership and trainer application. It uses fictional data in separate browser sessions. The [scope freeze](docs/product/mvp-scope.md#stage-3-freeze) lists demo limits and remaining release checks.

## Run locally

Use Node 24.7 or newer and npm 11. From the repository root run

```sh
npm ci
npm run dev:demo
```

The `dev:demo` command explicitly uses the disposable database even when your private `.env` points to Atlas. Use `npm run dev` to respect your configured database instead.

**Demo login fails?** Check the sign-in page header. **Demo** means the private login sheet works on this server. **External** means demo accounts are skipped. Start `npm run dev:demo` and use its printed Local URL. **Local** means availability is still unknown. An older API needs restarting to report this flag. A signed-out `GET /auth/me` can return 401 normally. Check the response to `POST /auth/login` for an actual sign-in failure.

Open the **Local** URL printed in the terminal. The defaults are [EasyFitTrack](http://127.0.0.1:5173/) and API port 3001. If either port is occupied, the combined launcher chooses an available port and points the frontend to its own API. For example, you may see 5174 and 3002. Use the printed frontend URL for all links below. Press Ctrl+C in that terminal to stop the pair. Restart after API source changes. The web app reloads automatically.

The default demo starts a disposable single-member MongoDB 8.2.11 replica set on loopback. The first run needs internet access to download the MongoDB binary. The initial download was about 77 MB on macOS arm64. Each restart clears local edits, reviews, registrations and sessions, then restores two vacancies, four applications, two confirmed staff records, four chat histories, seven membership examples, four gyms and the 15 roster accounts from the same private sheet. Wait for **System online**.

For [live chat](docs/demo/README.md#private-chat-walkthrough), sign in as **member4** and **trainer1** in separate browser profiles. Open **Chat** at Lime Yard and send a message. Switch to Summit Loop for a different history. **owner1** can start a separate staff conversation.

### Try sign-in

1. If an older server is still running, press Ctrl+C in its terminal before starting the new version. Do not run a second copy on the same ports.
2. Choose a role, click a sample email and use the matching password from `private/demo-logins.csv`. The demo creates that Git-ignored file on first use and preserves it across restarts. Keep it out of screenshots and source control.
3. Try trainer1, switch to Member, refresh, then sign out. Use **Sign in → Create account** to register a fictional name, a new email ending in `.test` and an unused 12–128 character demo password. Sign in separately after registration.
4. While signed in as a member, visit [the admin workspace](http://127.0.0.1:5173/account/admin) and expect an access error. See [the walkthrough](docs/foundation-walkthrough.md) for checks and file roles.

### Try the redesigned dashboards

See the [four-role demo walkthrough](docs/demo/README.md#dashboard-walkthrough). The panel icon at the top left opens or closes desktop navigation. The saved preference applies in this browser. On smaller screens use **Menu**.

### Try profiles

- Start with **Member → member1 → Edit fitness profile**. Select two goals and choose one as primary. Choose **Home → No gym needed**. Save and refresh. Try **Find a gym** to show the area and distance fields. Switching back and saving clears those values.
- Use **Create trainer profile** to add a professional summary, coaching experience and specializations. Switch to Member and back. Your saved details stay on one account.
- For fresh onboarding choose **Create account → Train** or **Coach**. Sign in after registration to complete that form. The current demo stores a preferred distance of 1–100 km. Search by area in the directory.

### Try gym verification

1. Sign in as owner3 and open Riverline Studio. Select **Request verification**. Enter a fictional reference such as `DEMO-RIVER-42` or choose **Alternative site check** and write a fictional visit note. Submit the request.
2. In a separate private browser window, sign in as admin1. Open Riverline Studio in the pending queue. Approve and confirm, or reject with a reason and try resubmission.
3. Return to the owner window and select **Refresh gyms**. After approval, open **View public listing**. Only the approved revision is visible to visitors.
4. For a new gym, choose **Run a gym** at registration or **Register a gym** from a member account. Add a plan before requesting verification. Use owner2 to switch between two independent gyms.

### Try gym discovery

1. Open [Find gyms](http://127.0.0.1:5173/gyms) from the home page or a member or trainer workspace. A fresh demo lists Lime Yard and Summit Loop.
2. Enter **Park** and a maximum plan price of **1200**. Select **Search**. Only Lime Yard qualifies. Open **View plans** and use **Back to results** to keep your filters.
3. Save **North Park** and **8 km** in your fitness profile. Choose **Use saved area** in the directory to apply the area. **Edit preference** opens the training step of the profile. Distance stays a preference because the fictional gyms have no coordinates.

### Try memberships

1. From **Member → member1**, choose **Find gyms → Lime Yard → Request membership → Send request**. Open **My memberships** for the current status.
2. In a separate private window use **Gym owner → owner1 → Memberships**. Select **Requested**, find Vani Jain, and confirm approval. Select **Awaiting payment**, then **Record payment** for Vani.
3. Try ₹1,199.99 to see the shortfall error. Enter ₹1,200, select UPI and confirm. Only record fictional offline payments. Refresh memberships in the member window to see the active dates.
4. Try member4 for simultaneous memberships, trainer1 for personal access, or member5 for expired history. See [Part 6 checks](docs/foundation-walkthrough.md#check-part-6-in-a-browser) for free trials and renewals.

### Try hiring

1. In **Gym owner → Hiring**, use owner2 to post a role for Summit Loop. Choose whether verification is required. Switching to Cedar Steps keeps hiring locked until gym verification.
2. In a separate browser session, sign in as trainer2 and open **Trainer jobs**. Try a role that accepts all trainers. Only a verified trainer such as trainer1 can apply for the seeded Strength Coach role.
3. Refresh hiring as the owner, filter by vacancy and shortlist, accept or reject the application. The trainer can refresh **My applications** to check the result. Acceptance leaves staff permissions unchanged.

### Try nutrition and weight tracking

Sign in with a fictional member or trainer. Open **My nutrition**, set manual targets, then add a food. The daily summary uses India time. Open **Weight history** to log fictional measurements. Select a row to highlight it on the chart. These records stay private to your account and reset when the disposable server restarts.

See the [Part 8 walkthrough and sources](docs/foundation-walkthrough.md#check-part-8-in-a-browser).

### Try workouts

1. Sign in as **member1** or **trainer2**. Select **My workouts → Log workout**. Use fictional activity for the demo.
2. Search for **Squat**, enter reps and optionally kg. **Add set** copies the previous set for editing. Use **Add exercise** to add **Plank** and record seconds.
3. Choose **Save workout**. Refresh and check the date and sets in **My workouts**. Trainers can switch to Member and open the same history. No gym membership is required. [Full walkthrough](docs/foundation-walkthrough.md#check-part-7-in-a-browser)

For a built local preview run `npm run build` and then `npm start`. Open [the Express origin](http://127.0.0.1:3001/). Keep development dependencies installed for disposable MongoDB. Stop the dev server first if using the same API port.

### Configuration and troubleshooting

Use only free services across this project. The local demo needs no provider, credentials or separate MongoDB installation.

- The API reads the optional `.env` beside the root `package.json`. To create it on a fresh checkout, run `cp -n .env.example .env`. Keep `DATABASE_MODE=demo` and leave `MONGODB_URI` empty for the disposable demo. The app generates the local URI on startup.
- For a separately running free MongoDB replica set, set `DATABASE_MODE=external` and put the connection string, including a database name, in `MONGODB_URI` in the private file. See the [credential-free example](.env.example). External mode skips the synthetic import. Use only fictional data. Never paste secrets into chat, the example, or a `VITE_` variable.
- Shell values override the file. Set `PORT` in the shell so the API and Vite proxy use the same port. Restart the development command after editing `.env`. Tests ignore the private file. Use the exact 127.0.0.1 URL from the terminal so the request origin matches.
- If a file import error appears during an edit, confirm the new file is saved, then reload the page. If [gym search](http://127.0.0.1:5173/api/v1/gyms?area=North) still returns 404, stop the older combined server with Ctrl+C and start it once with `npm run dev:demo` for synthetic accounts. Restarting resets the demo database.
- Check `/health/live` to verify Express is running. `/health/ready` returns 503 until MongoDB is reachable and 200 when ready. After a startup failure the server retries every ten seconds. The footer's Retry button checks status immediately.
- Both root dev commands can run alongside an existing server. Each demo instance has separate disposable data. Standalone workspace commands still need the configured ports available. Chrome tests use ports 3017 and 39178.

### Checks

| Command | Purpose |
| --- | --- |
| `npm run typecheck` | Strict TypeScript checks for the web app, API, shared schemas and Playwright tests |
| `npm test` | API tests including real transactions against disposable MongoDB |
| `npm run test:e2e` | Build, start and exercise the UI using locally installed Google Chrome. Screenshots go to test-results/. |
| `npm run test:e2e -- tests/e2e/access.spec.ts` | Recheck shared tabs, delayed identity responses and branch changes. See the [Stage 4 results](evidence/04-test/README.md#eft-034--stage-4-release-tests). |
| `npm run test:e2e -- tests/e2e/review.spec.ts` | Check keyboard navigation, contrast, mobile layout and session changes. See the [Stage 5 findings, screenshots and limits](evidence/05-review/README.md). |
| `npm audit` | Check the lockfile for reported dependency vulnerabilities |

## Start here

| For | Read |
| --- | --- |
| Returning to work | [Current plan and approval gates](PLANS.md) · [Agent instructions](AGENTS.md) |
| Understanding the product | [Goals](GOALS.md) · [Product vision](docs/product/product-vision.md) |
| Defining this release | [Approved MVP](docs/product/mvp-scope.md) · [Backlog](BACKLOG.md) |
| Reviewing features | [Requirements](docs/product/requirements.md) · [Roles and permissions](docs/product/user-roles.md) · [User journeys](docs/product/user-journeys.md) |
| Learning the codebase | [Run commands, verification checklist and file-by-file walkthrough](docs/foundation-walkthrough.md) |
| Technical decisions | [MERN and TypeScript](docs/decisions/0001-mern-typescript.md) · [React, Vite and Tailwind CSS](docs/decisions/0002-frontend.md) · [Supporting technology options](docs/technology-options.md) |
| Backend and build | [Approved architecture and database relationships](docs/backend-architecture.md) · [API contract](docs/api-contract.md) · [Implementation plan](docs/implementation-plan.md) |
| Competition demo | [Accounts, gym scenarios and provisioning plan](docs/demo/README.md) |
| Competition evidence | [Evidence pack](evidence/README.md) · [Index](evidence/evidence-index.md) · [Change history](CHANGELOG.md) |

Use only synthetic demo data and sanitized evidence in this workspace. Keep private source material outside the repository.
