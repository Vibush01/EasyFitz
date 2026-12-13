# EFT-016 · Stage 3, Part 1

13 December 2026 · Local foundation · [Plan](../../docs/implementation-plan.md) · [Tests and fixes](../04-test/README.md)

The owner asked “Let start with stage 3 part 1 if stage 1 and 2 completed”. The existing approved architecture, release scope, API proposal and Part 1 plan supported starting the foundation. Part 2 follows owner review.

- The [root workspace](../../package.json) coordinates the two strict TypeScript apps. The [development runner](../../scripts/dev.mjs) starts Vite and Express. The production server serves the built browser files and JSON endpoints on one origin.
- The [server](../../apps/api/src/server.ts) starts before the database so the [health endpoints](../../apps/api/src/app.ts) can report connection progress. The [database module](../../apps/api/src/db/connection.ts) checks connectivity and cleans up the replica set on shutdown.
- The [React shell](../../apps/web/src/main.tsx) supports four preview links, keyboard navigation, saved themes and a [connection indicator](../../apps/web/src/app/Connection.tsx). Only synthetic account identifiers appear. Authentication and database provisioning of users belong to Part 2.
- The hero is an original generated sports image prepared with the imagegen skill and converted to a local JPEG. The mark is a custom SVG. Manrope and Anton ship locally from Fontsource.

## Captured previews

Playwright captured these images from the production build. [Desktop](EFT-016-desktop.png) · [Light theme](EFT-016-light.png) · [Mobile](EFT-016-mobile.png)

## MANUAL EVIDENCE REQUIRED

Save the owner request and response with the actual model setting if visible as EFT-016-foundation.png under EasyFitTrack/Codex-Evidence/03-Build/. Capture the test summary under 04-Test/EFT-016-results.png. Keep a sanitized session export privately where available. The three app images above can be reused.

# EFT-017 · Stage 3, Part 2

13 December 2026 · The owner requested “Lets move to part 2 of stage 3”. The [identity plan](../../docs/implementation-plan.md) covers synthetic sign-in, registration, session protection and tenant isolation fixtures. [Test record](../04-test/README.md)

- The [provisioner](../../apps/api/src/db/demo.ts) checks the private sheet and public roster, imports 15 identities and records both reviewer grants. It runs only for the local disposable replica. Browser tests use independent passwords.
- The [identity routes](../../apps/api/src/modules/identity/routes.ts) and [middleware](../../apps/api/src/middleware/security.ts) enforce the initial session and access rules. Password hashing uses [Node’s Argon2 API](https://nodejs.org/docs/latest-v24.x/api/crypto.html#cryptoargon2algorithm-parameters-callback) with the 19 MiB, two-pass, one-lane configuration from [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).
- [React account screens](../../apps/web/src/features/auth/Account.tsx) use the signed-in identity and permitted views. A demo owner landing screen grants no access to gym data. Gym grants are exercised with test-only records until Part 4.
- Chrome captures show [desktop sign-in](EFT-017-signin.png) before password entry and [the mobile account](EFT-017-account.png) with a fictional name.

## MANUAL EVIDENCE REQUIRED

- [ ] Save the owner request, completion summary and visible model settings as `EasyFitTrack/Codex-Evidence/03-Build/EFT-017-identity.png`.
- [ ] Save the passing terminal summaries as `EasyFitTrack/Codex-Evidence/04-Test/EFT-017-results.png`. Crop personal paths and omit request details.
- [ ] If supported, keep a sanitized session export in the private 03-Build folder. Exclude credentials, cookies, tokens and raw network traffic.

# EFT-018 · Stage 3, Part 3

13 December 2026 · The owner requested “let's continue with the stage 3 part 3”. See the [profile walkthrough](../../docs/foundation-walkthrough.md) and [test record](../04-test/README.md).

- The [forms](../../apps/web/src/features/profiles/Forms.tsx) use React Hook Form and the [shared validation schema](../../packages/profiles/index.ts). The Train or Coach choice selects an onboarding flow after login. It cannot authorize a workspace.
- The [API](../../apps/api/src/modules/profiles/routes.ts) stores personal preferences separately from professional details. The [access check](../../apps/api/src/modules/identity/access.ts) now looks up the trainer record. The importer creates four trainer profiles with fictional verification flags.
- Chrome screenshots show [multiple goals](EFT-018-goals.png), [mobile gym preferences](EFT-018-distance.png) and [the trainer workspace](EFT-018-trainer.png). The name, area and coaching details are synthetic.

## MANUAL EVIDENCE REQUIRED

- [ ] Save the request, completion summary and visible model settings in `EasyFitTrack/Codex-Evidence/03-Build/EFT-018-profiles.png`.
- [ ] Capture the passing API and Chrome totals in `EasyFitTrack/Codex-Evidence/04-Test/EFT-018-results.png`. Crop personal paths.
- [ ] If available, retain a sanitized session export in the private 03-Build folder. Exclude credentials, raw requests and private account files.

# EFT-019 · Stage 3, Part 4

13 December 2026 · The owner requested “lets start with step 3 part 4”. The [gym workflow](../../docs/foundation-walkthrough.md) implements J2–J3 on the local demo.

- [Gym models](../../apps/api/src/modules/gyms/models.ts) embed the plan terms with the editable and approved listing versions. Separate review records preserve submitted snapshots and private evidence. Only the approved fields reach public visitors.
- [API routes](../../apps/api/src/modules/gyms/routes.ts) check active gym grants, freeze pending revisions, require independent review and commit the decision with the publication change. The browser sends a creation key to protect retries.
- Chrome captures show the [owner draft](EFT-019-owner.png), [admin queue](EFT-019-queue.png) and [mobile gym switcher](EFT-019-mobile.png) with fictional data. [Results](../04-test/README.md)

## MANUAL EVIDENCE REQUIRED

- [ ] Save the owner request, outcome and visible model settings in `EasyFitTrack/Codex-Evidence/03-Build/EFT-019-verification.png`.
- [ ] Capture passing totals in `EasyFitTrack/Codex-Evidence/04-Test/EFT-019-results.png`. Crop personal paths and private evidence.
- [ ] Keep a sanitized session export in the private 03-Build folder if available. Exclude credentials, private files, network details and raw verification notes.

# EFT-021 · Gym discovery · 13 December 2026

- The [directory](../../apps/web/src/features/gyms/Directory.tsx) opens from Home and the member and trainer workspaces. The visitor can combine three filters and return from a listing without losing the query. An explicit action applies the saved area. The preferred distance is editable and stays out of public searches.
- The [public API](../../apps/api/src/modules/gyms/routes.ts) filters approved snapshots before pagination. The starting price reflects the cheapest approved plan, including a free plan when available.
- Inspected the [desktop directory](EFT-021-discovery.png) and [mobile saved-area search](EFT-021-mobile.png) in Chrome captures with fictional data. See the [test record](../04-test/README.md) and [walkthrough](../../docs/foundation-walkthrough.md#check-part-5-in-a-browser).

## MANUAL EVIDENCE REQUIRED

- [ ] Save the task request, result and visible model settings in `EasyFitTrack/Codex-Evidence/03-Build/EFT-021-discovery.png`.
- [ ] Capture the passing type check, build and test totals in `EasyFitTrack/Codex-Evidence/04-Test/EFT-021-results.png`. Crop personal paths, private tabs and credentials.
- [ ] If supported, keep a sanitized session export in the private `EasyFitTrack/Codex-Evidence/03-Build/` folder. Exclude login sheets, secrets, private paths and session details.

# EFT-026 · Memberships · 13 December 2026

The owner confirmed cash, UPI, card and bank transfer as offline methods, one trial per person per gym, renewal after expiry, and calendar months in India time. Paid access begins on full payment confirmation after approval. Free access begins on approval. The [membership API](../../apps/api/src/modules/memberships/routes.ts) records the agreed price, the payment and the responsible actors. A retry cannot extend access. All seven local examples use synthetic data.

Chrome captures show the [owner recording a payment](EFT-026-payment.png) and [active membership on mobile](EFT-026-mobile.png). See the [test record](../04-test/README.md) and [demo instructions](../../docs/foundation-walkthrough.md#check-part-6-in-a-browser).

## MANUAL EVIDENCE REQUIRED

- [ ] Save the task, owner decisions, outcome and visible model settings in `EasyFitTrack/Codex-Evidence/03-Build/EFT-026-memberships.png`.
- [ ] Capture the test totals in `EasyFitTrack/Codex-Evidence/04-Test/EFT-026-results.png`. Exclude paths, credentials, network details and private tabs. Keep any supported sanitized session export in the private 03-Build folder.

# EFT-028 · Personal workouts · 13 December 2026

Members and trainers log sessions from **My workouts**. The [editor](../../apps/web/src/features/workouts/Workouts.tsx) supports reps with optional kg and timed sets in seconds. The shared catalogue supplies 18 exercises. The [API](../../apps/api/src/modules/workouts/routes.ts) validates entries and stores exercise snapshots with the authenticated account. History uses completion time and stays available without a gym.

Chrome captures show a [trainer logging a mixed workout](EFT-028-workout.png) and the [same account’s member view on mobile](EFT-028-mobile.png) with synthetic activity. See the [walkthrough](../../docs/foundation-walkthrough.md#check-part-7-in-a-browser) and [test record](../04-test/README.md).

## MANUAL EVIDENCE REQUIRED

- [ ] Save the task request, outcome and visible model settings in `EasyFitTrack/Codex-Evidence/03-Build/EFT-028-workouts.png`.
- [ ] Capture passing check totals in `EasyFitTrack/Codex-Evidence/04-Test/EFT-028-results.png`. Exclude credentials, personal records, private paths and headers. Save any supported sanitized export privately in 03-Build.

# EFT-030 · Nutrition and progress · 13 December 2026

Members and trainers can log meals and weight without gym access. [Daily targets and food log](EFT-030-nutrition.png) show a desktop member view after trainer entry. [Mobile weight chart](EFT-030-progress.png) shows an earlier date highlighted from the table. Both are Chrome captures with fictional values. See the [source and file guide](../../docs/foundation-walkthrough.md#check-part-8-in-a-browser) for the local catalogue and calculations. Manual targets are shared across dates. Automated recommendations, custom recipes and streaks remain outside this part.

## MANUAL EVIDENCE REQUIRED

- [ ] Capture the task request, result and visible model settings in `EasyFitTrack/Codex-Evidence/03-Build/EFT-030-nutrition.png`.
- [ ] Capture test totals in `EasyFitTrack/Codex-Evidence/04-Test/EFT-030-results.png`. Exclude private paths, credentials, headers and real records. Keep any supported sanitized session export privately in 03-Build.

# EFT-031 · Recruitment · 13 December 2026

A verified owner can post a coaching role and review a professional snapshot for each submission. A trainer can search by role, gym or area and see the application decision. The [light mobile application](EFT-031-apply.png) and [dark owner shortlist](EFT-031-hiring.png) are Chrome captures from the same synthetic flow. Eligibility depends on the vacancy and current trainer credentials. Hiring grants no staff access. [Walkthrough](../../docs/foundation-walkthrough.md#check-part-9-in-a-browser)

## MANUAL EVIDENCE REQUIRED

- [ ] Capture the task, visible model settings and hiring result in `EasyFitTrack/Codex-Evidence/03-Build/EFT-031-recruitment.png`. Keep any supported sanitized session export in the same private folder.

# EFT-032 · Integrated demo · 13 December 2026

The final build connects the six [acceptance journeys](../../docs/product/user-journeys.md) in one [browser rehearsal](../../tests/e2e/journeys.spec.ts). The [test record](../04-test/README.md#eft-032--integration-and-reset--13-december-2026) covers the connected flow and reset. The [frozen scope](../../docs/product/mvp-scope.md#stage-3-freeze) excludes optional extensions while release checks proceed.
