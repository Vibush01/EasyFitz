# Competition build plan

**13 December 2026** · The [architecture](backend-architecture.md) is approved. This plan translates the [release scope](product/mvp-scope.md) and [API contract](api-contract.md) into ten independently checkable parts. The owner requested Parts 9 and 10 together after the first eight parts.

## Part 1 · Foundation

Completed on 13 December 2026. See the [build record](../evidence/03-build/README.md) and [test results](../evidence/04-test/README.md).

**Demonstration** — Start both apps from a clean checkout, open the responsive EasyFitTrack shell, switch between dark and light themes, and see the API's readiness change when the local demo database connects. This gives us a way to distinguish a frontend routing issue from a database startup failure before adding login.

| Estimate | Files to introduce | Work and acceptance check |
| --- | --- | --- |
| 1 hour | Root `package.json`, lockfile, base TypeScript config, `apps/web/package.json`, `apps/api/package.json` | Set up private npm workspaces and strict type checks. Verify installation from the lockfile. |
| 1 hour | `apps/api/src/app.ts`, `server.ts`, `config/env.ts`, `db/connection.ts` | Separate app creation from listening. Validate environment settings, connect Mongoose and close connections on shutdown. Keep database credentials server-side. |
| 1 hour | `apps/api/src/db/local-demo.ts`, API tests | Start a disposable local replica set for demo and tests. Confirm live returns 200, ready returns 503 while disconnected, then 200 after connection. Test a transaction and clean shutdown. |
| 1.5 hours | `apps/web/index.html`, `vite.config.ts`, `src/main.tsx`, `src/app/`, `src/styles.css` | Add the shell, router, theme preference and a demo label. Proxy local API and probe paths. Test narrow screens, keyboard navigation and both themes. Serve the built app and API from one origin. |
| 0.5 hour | Root scripts, README and test evidence | Verify type checks, build, tests, direct browser navigation and JSON 404 behavior under `/api/v1`. Record exact setup commands and known issues. |

### Dependencies and local environment

Proposed Part 1 dependencies are React, React DOM, React Router, Express, Mongoose and Zod. Development tools are TypeScript, relevant types, Vite with React and Tailwind CSS plugins, Tailwind CSS, tsx, Vitest, Supertest and mongodb-memory-server-core. Resolve compatible versions at setup and commit the lockfile with the first approved code checkpoint. Add form, session and hashing libraries in the parts that use them.

The workspace check found Node 24.16.0 and npm 11.13.0. The shell could not locate `mongod`, `mongosh` or Docker. For local evaluation, propose a one-member `MongoMemoryReplSet` using a pinned MongoDB binary downloaded on first use. Bind it to loopback and give tests separate data. The initial download requires network access. A local demo restart recreates the disposable database. Show that behavior in setup instructions and seed on startup once provisioning lands. A configured external database uses its own connection and must never receive automatic demo imports. [MongoDB Memory Server quick start](https://typegoose.github.io/mongodb-memory-server/docs/guides/quick-start-guide/).

### Navigation and visual behavior

The first screen is a compact demo start page. Put the brand, demo indicator and theme control in the header. Show the available starting action and current connection state, including retry when the database is unavailable. Add navigation destinations as working routes land.

| View | Primary action | Secondary content |
| --- | --- | --- |
| Member home | Log workout or meal | Weight trend, current membership and gym search |
| Trainer workspace | Find vacancies | Applications, editable professional profile and link back to personal tracking |
| Owner workspace | Review pending work for the selected gym | Verification, plans, membership and hiring queues |
| Reviewer workspace | Open a submitted gym revision | Evidence, approve or reject, required rejection reason |

Use a single-column layout on narrow screens and a rail with a content area on wide screens. Keep the active gym visible throughout owner actions. Use black surfaces and neon green accents in dark mode, light surfaces and darker green text in light mode. Pair status colors with words. Check focus order, validation messages, zoom and reduced motion. On workspace change, cancel pending requests and clear private view state before loading the selected scope.

## Part 2 · Identity

Completed for the local competition demo on 13 December 2026. See the [sign-in checks](foundation-walkthrough.md) and [test record](../evidence/04-test/README.md). Only demo identities are imported at this milestone. The two gym access fixtures exist solely in integration tests. Part 3 replaced the initial trainer view flag with an editable trainer profile.

## Part 3 · Profiles

Completed for the local demo on 13 December 2026. The onboarding forms collect goals, training preferences and optional equipment. The trainer profile controls the trainer view. The [walkthrough](foundation-walkthrough.md) covers editing and switching. No owner grants, memberships or verification rights follow from these choices.

## Part 4 · Gym verification

Implemented the local J2 and J3 demo journeys on 13 December 2026. The [walkthrough](foundation-walkthrough.md) covers independent owner workspaces, membership plans, private review snapshots, rejection, resubmission and the public listing.

## Part 5 · Gym discovery

Implemented the search and plan inspection portion of J4 on 13 December 2026. [Find gyms](foundation-walkthrough.md#check-part-5-in-a-browser) combines an area, name and inclusive price ceiling on the last approved revision. The directory offers the saved area and a shortcut to edit the preferred distance. Coordinate-based matching remains open. Part 6 covers membership requests, payment and expiry.

## Part 6 · Memberships

Implemented J4 and J5 in the disposable demo on 13 December 2026. [Membership checks](foundation-walkthrough.md#check-part-6-in-a-browser) cover owner approval, offline payment, demo history and renewal. The API uses a snapshot of the selected plan, a unique open membership per person and gym, and an exclusive end instant. Chat and ticket access remain separate future features.

## Part 7 · Personal workouts

[Quick logging and history](foundation-walkthrough.md#check-part-7-in-a-browser) now cover the workout portion of J1. Both personal views use one account-scoped history. The 18-entry library is a shared constant so the same exercise identifiers work on a fresh demo and no separate exercise import is required. Each MongoDB session retains the exercise labels and measurements used at save time. Templates, custom exercises and streaks remain outside this part.

## Part 8 · Nutrition and progress

The [personal tracking demo](foundation-walkthrough.md#check-part-8-in-a-browser) completes the individual features for J1. Food snapshots preserve the basis of each entry. Daily totals use India time, and both views share private manual targets and weight history. The chart and table show the same page of up to 20 measurements. Part 10 connects these actions to the same account’s job application.

## Part 9 · Recruitment

The [hiring walkthrough](foundation-walkthrough.md#check-part-9-in-a-browser) covers credential policies, applicant snapshots, verified gym access, application status and terminal decisions. Both seed roles and their applicants are included. No employment or staff permissions are created.

## Part 10 · Integrated rehearsal and scope freeze

Completed locally on 13 December 2026. The [browser rehearsal](../tests/e2e/journeys.spec.ts) connects all six acceptance journeys. The [database rehearsal](../apps/api/tests/demo.test.ts) repeats provisioning and starts a separate disposable replica. The expiry test reopens actual personal records at the exclusive end instant. See [results](../evidence/04-test/README.md#eft-032--integration-and-reset--13-december-2026) and [scope limits](product/mvp-scope.md#stage-3-freeze). Release validation is a separate stage.

## Parts 2–10 · Incremental delivery

Each part includes its tests, review, setup changes and evidence. Use the [calendar](../PLANS.md) for target dates and the [journeys](product/user-journeys.md) for cross-feature acceptance. The hours are estimates.

| Part | Hours | Work and proof |
| --- | ---: | --- |
| 2 · Identity | 6 | Add Argon2id, Express sessions, MongoDB session storage, CSRF and throttling. Import 15 synthetic identities privately. Test sign-in, rotation, logout, timeout, revoked access and two isolated gym grants using fixtures. |
| 3 · Profiles | 5 | Build conditional forms using React Hook Form and Zod. Test home-only signup, gym distance preferences, editable goals, trainer creation and switching back. |
| 4 · Verification | 6 | Connect gym ownership, drafts, plans, snapshots and reviewer decisions. Import gyms A–D. Demonstrate J2–J3 and reject cross-gym edits, self-review and competing decisions. |
| 5 · Discovery | 5 | List approved gyms by area, name and plan price. Verify D appears only after approval. Keep preferred radius editable. Radius-based results depend on reliable coordinates. |
| 6 · Memberships | 6 | Import seven membership examples. Exercise J4–J5. Test plan changes, concurrent requests, payment retries, full amount, free trial, month end and expiry with a controlled clock. |
| 7 · Workouts | 6 | Create the basic exercise list, set entry and personal history. Verify another member, an owner and a reviewer cannot read someone else's records. |
| 8 · Nutrition and progress | 5 | Finish J1 with manual targets, food entries, day totals, weight chart and accessible data table. Test units, missing values and day boundaries. Verify each food against a named source before importing it. |
| 9 · Recruitment | 5 | Import both vacancy policies and applications. Demonstrate J6, including duplicate applications, trainer eligibility and owner isolation. |
| 10 · Integration | 5 | Rehearse all six journeys with fresh synthetic data and the [roster](demo/README.md). Check repeat import and reset in disposable tests. Freeze scope and record remaining defects. |

## Planning assumptions and risks

- Use a private synthetic reference or an alternative site-check note for gym review. Discard demo evidence on reset. Keep real document collection out of the demo.
- Use area and price filtering plus a saved distance preference. Use the confirmed membership rules in the API contract.
- For the first food catalog, choose a small set of ingredients common in Indian meals with verified values, food IDs, preparation state, quantity basis and publication metadata. Review individual entries before use. [USDA FoodData Central data documentation](https://fdc.nal.usda.gov/data-documentation/).
- The 54-hour estimate uses all 18 three-hour days. Database setup, login and seed integration are the largest early uncertainties. Re-estimate after Parts 1 and 2 using actual time and failures. Defer optional work and review any required scope change with the owner. Protect the eight-day release reserve.

## Test, release and recovery

Use Vitest for business rules, Supertest against the Express app with an isolated MongoDB replica set for API behavior, and Playwright for the six browser journeys. Check a fresh install, strict types, automated tests and production build locally, then propose the same checks in GitHub Actions. Use disposable test accounts in CI. Keep the private operator sheet and database credentials out of CI artifacts.

Target a runnable local release with a lockfile, import instructions and demo guide. Review critical access and payment failures before release. Smoke-test from a clean checkout, including first-use downloads, then document actual commands and results. Restore a disposable demo by recreating its baseline and issuing new sessions. For any later persistent environment, rehearse backup and restore before admitting real data. Deployment and publishing follow the owner's approval.
