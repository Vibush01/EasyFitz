# EasyFitTrack

EasyFitTrack connects personal fitness tracking, gym discovery, membership management and trainer hiring. People can track workouts at home, join a gym or become a trainer without losing their history. One owner can operate multiple independent gyms and branches.

**Stage 3 · Part 4 complete · 13 December 2026** — Register a fictional member or sign in as one of 15 demo users. Choose fitness goals, save home or gym preferences and add an editable trainer profile to the same account. Register gyms, add membership plans and review fictional verification submissions.

![EasyFitTrack desktop preview](evidence/03-build/EFT-016-desktop.png)

## Run locally

Use Node 24.7 or newer and npm 11. From the repository root run

```sh
npm ci
npm run dev
```

Open [EasyFitTrack](http://127.0.0.1:5173/). Vite proxies the API to 127.0.0.1 on port 3001. Stop both with Ctrl+C. Restart the development command after API source changes. The web app reloads automatically.

The default demo starts a disposable single-member MongoDB 8.2.11 replica set on loopback. The first run needs internet access to download the MongoDB binary. The initial download was about 77 MB on macOS arm64. Each restart clears local edits, reviews, registrations and sessions, then restores four gyms and the 15 roster accounts from the same private sheet. Wait for **System online**.

### Try sign-in

1. If an older server is still running, press Ctrl+C in its terminal before starting the new version. Do not run a second copy on the same ports.
2. Choose a role, click a sample email and use the matching password from `private/demo-logins.csv`. The demo creates that Git-ignored file on first use and preserves it across restarts. Keep it out of screenshots and source control.
3. Try trainer1, switch to Member, refresh, then sign out. Use **Sign in → Create account** to register a fictional name, a new email ending in `.test` and an unused 12–128 character demo password. Sign in separately after registration.
4. While signed in as a member, visit [the admin workspace](http://127.0.0.1:5173/account/admin) and expect an access error. See [the walkthrough](docs/foundation-walkthrough.md) for checks and file roles.

### Try profiles

- Start with **Member → member1 → Edit fitness profile**. Select two goals and choose one as primary. Choose **Home → No gym needed**. Save and refresh. Try **Find a gym** to show the area and distance fields. Switching back and saving clears those values.
- Use **Create trainer profile** to add a professional summary, coaching experience and specializations. Switch to Member and back. Your saved details stay on one account.
- For fresh onboarding choose **Create account → Train** or **Coach**. Sign in after registration to complete that form. The current demo stores a preferred distance of 1–100 km. Location search comes later.

### Try gym verification

1. Sign in as owner3 and open Riverline Studio. Select **Request verification**. Enter a fictional reference such as `DEMO-RIVER-42` or choose **Alternative site check** and write a fictional visit note. Submit the request.
2. In a separate private browser window, sign in as admin1. Open Riverline Studio in the pending queue. Approve and confirm, or reject with a reason and try resubmission.
3. Return to the owner window and select **Refresh gyms**. After approval, open **View public listing**. Only the approved revision is visible to visitors.
4. For a new gym, choose **Run a gym** at registration or **Register a gym** from a member account. Add a plan before requesting verification. Use owner2 to switch between two independent gyms.

For a built local preview run `npm run build` and then `npm start`. Open [the Express origin](http://127.0.0.1:3001/). Keep development dependencies installed for disposable MongoDB. Stop the dev server first if using the same API port.

### Configuration and troubleshooting

- No environment secrets are needed for local demo mode. Use the exact 127.0.0.1 URL above so the request origin matches. Set `PORT` in the shell to change the API port. For an existing MongoDB deployment explicitly set both `DATABASE_MODE=external` and `MONGODB_URI` in the server environment. External mode does not import demo users. This build is for loopback testing with fictional data only. Keep connection strings private. Never prefix them with VITE_.
- Check `/health/live` to verify Express is running. `/health/ready` returns 503 until MongoDB is reachable and 200 when ready. After a startup failure the server retries every ten seconds. The footer's Retry button checks status immediately.
- Keep ports 5173 and 3001 available for development. The Chrome tests start an isolated server on port 3017.

### Checks

| Command | Purpose |
| --- | --- |
| `npm run typecheck` | Strict TypeScript checks for the web app, API and shared schemas |
| `npm test` | API tests including real transactions against disposable MongoDB |
| `npm run test:e2e` | Build, start and exercise the UI using locally installed Google Chrome. Screenshots go to test-results/. |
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

Use only synthetic demo data and sanitized evidence in this workspace. Keep private source material outside a future public repository.
