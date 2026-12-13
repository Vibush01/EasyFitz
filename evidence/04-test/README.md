# EFT-016 · Foundation test record

13 December 2026 · macOS arm64 · Node 24.16.0 · npm 11.13.0 · MongoDB 8.2.11 · Chrome

| Command | Observed result |
| --- | --- |
| `npm ci --no-fund` | Clean installation from the final lockfile succeeded. |
| `npm audit` and `npm ls mongodb` | Zero reported vulnerabilities and one deduplicated driver version, 7.9.1. |
| `npm run typecheck` | Both app workspaces passed. |
| `npm test` | Six checks passed. Includes validation, error privacy, API fallback, actual replica set commit, rollback and shutdown. [Tests](../../apps/api/tests/foundation.test.ts) |
| `npm run test:e2e` | Production build and three Chrome tests passed. Keyboard navigation, theme persistence, four direct preview routes, 15 synthetic identities, mobile layout and simulated health failures with retry. [Tests](../../tests/e2e/foundation.spec.ts) |
| `npm run dev` and loopback HTTP requests | Vite served the root, TypeScript, CSS and trainer route. Proxied live and ready returned 200. An unknown API endpoint returned JSON 404. |

## Failures and resolutions

1. The sandbox blocked registry access and local TCP listeners. Repeated the installation and tests with authorized network and loopback permissions.
2. npm flagged two critical dependency findings through the local MongoDB helper. The automatic fix retained driver 7.5.0. Pinned 7.9.1 through the root override, rebuilt the lockfile and placed the development helper at the workspace root so npm applies the override consistently. Verified a clean tree, audit and actual transactions. Revisit the override when the helper accepts the patched driver range.
3. The initial browser tests passed but teardown raced MongoDB shutdown. Isolated the child process group so Express can close its connection before stopping the replica set. All three browser checks passed again without the connection-refused error. The terminal reported a color environment warning.
4. The interactive browser bridge was unavailable. Automated Chrome tests and screenshot inspection covered the built app, and direct HTTP checks covered development routing.

Part 2 adds identity, authorization and tenant isolation coverage. These results apply to the local disposable demo.

# EFT-017 · Identity test record

13 December 2026 · Local disposable MongoDB · Node 24.16.0 · Chrome

| Check | Observed result |
| --- | --- |
| `npm run typecheck` | Both workspaces passed after separating bodyless logout from JSON responses in the Fetch helper. |
| `npm test` | 14 passed. Six foundation tests plus [eight identity tests](../../apps/api/tests/identity.test.ts). Covered repeat import, normalized duplicate registration, privilege injection, invalid origin and token, malformed JSON, ID rotation, replay, timeout, revocation, self-review policy, two-gym read and write isolation and throttling. |
| `npm run test:e2e` | Build and five Chrome checks passed. The [identity tests](../../tests/e2e/identity.spec.ts) sign in and out through all 15 test users, switch trainer to member, register on mobile, reject a wrong password and an unauthorized admin page, and verify logout. |
| Local Supertest smoke check using the compiled API and development origin | All 15 existing private login pairs resolved to their expected views. A fresh replica rejected the previous session with 401. The original sheet remained byte-for-byte unchanged. |
| Local Node timing sample | Six sequential random password checks averaged about 13 ms each for hashing and 13 ms for verification. This is a local observation only. |
| `npm audit` and `git check-ignore` | Zero reported vulnerabilities. Both operator and browser-test sheets are ignored. |

The sandbox blocked the npm registry and TCP listeners. Repeated those operations with network and loopback permission. The first mobile test immediately navigated away on Sign out, before the two-request logout finished. The client now uses the token returned by the protected read and sends one keepalive POST. The test waits for 204 and the home redirect, then verifies that direct navigation requires login. The rerun passed.

The already-running Part 1 process returned 404 for `/api/v1/auth/me` and was left untouched. Restart it to pick up the new API. All acceptance checks ran on isolated servers. This local demo uses HTTP on loopback, a per-process signing secret and in-process rate counters. Hosted HTTPS, persistent secret management, account recovery, MFA and business workflows remain outside this test record.

# EFT-018 · Profiles test record

13 December 2026 · Synthetic identities and isolated MongoDB · Local Chrome

| Command or check | Observed result |
| --- | --- |
| `npm run typecheck` | API, web app and shared profile schemas passed. |
| `npm test` | 18 passed. [Profile and identity checks](../../apps/api/tests/identity.test.ts) cover invalid and duplicate goals, incomplete setup, location cleanup, restricted access, injection, verification preservation, repeat import and one trainer record per account. |
| `npm run test:e2e` | Production build and eight Chrome tests passed. [Three profile tests](../../tests/e2e/profiles.spec.ts) cover both signup paths, keyboard selection, responsive layout, home-only setup, editing, cancellation, location opt-out and switching views. |
| Isolated Vite and tsx smoke check | Chrome opened registration, signed in and reached the first onboarding screen through the development proxy on separate local ports. |
| `npm ci --dry-run --ignore-scripts --offline --no-audit --no-fund` and `npm audit` | Lockfile dry run succeeded. Zero vulnerabilities reported. |

Registry access required the network permission retry. The initial workspace check reported a missing type-check command for the shared package. Added its own strict check. The shared workspace exports TypeScript directly to Node 24 and Vite. Only the two apps need build output.

Reviewing a passing screenshot showed a stale missing-goal warning after a selection. Cleared validation messages on edits, added regression assertions and checked the replacement screenshot. An additional browser test verifies removal of a primary goal and cancellation of an edit. No actual distance calculation, gym registration or fitness logging is claimed.

# EFT-019 · Gym setup and verification

13 December 2026 · Local disposable replica sets and Chrome

| Check | Observed result |
| --- | --- |
| `npm run typecheck` | All three workspaces passed after giving the browser resource loader an explicit optional result type. |
| `npm test` | 22 passed. [Gym tests](../../apps/api/tests/gyms.test.ts) exercised four seeded gyms, revoked grants, forbidden reads and writes, conflicting decisions, private evidence, publication, rejection, repeat import and simultaneous creation retries. |
| `npm run test:e2e` | Build and ten tests passed. [Two gym journeys](../../tests/e2e/gyms.spec.ts) verified registration, annual pricing, both evidence paths, rejection and correction, approval, signed-out access and independent mobile gym switching. |
| `npm audit` | Zero reported vulnerabilities. |

The initial browser test timed out locating the unit selector by exact label. Switched to the accessible combobox role. A subsequent run found an ambiguous area match during navigation. The final check waits for the public URL, verified label and public heading before reading the area. The older local process returned 404 on both new gym API paths. Restart the local server for Part 4. The isolated compiled app passed the suite.

# EFT-021 · Gym discovery · 13 December 2026

| Check | Observed result |
| --- | --- |
| `npm run typecheck` | Passed across the web, API and shared workspace. |
| `npm test` | 25 passed. [Gym API coverage](../../apps/api/tests/gyms.test.ts) includes literal matching, combined filters, invalid input, cursor boundaries, free and paid plans, private edits and a cheaper plan becoming searchable after approval. |
| `npm run test:e2e` | Build and 12 Chrome tests passed. [Directory tests](../../tests/e2e/gyms.spec.ts) covered an exact price boundary, returning from a listing, refresh, recovery after an interrupted fetch and the Riverline approval sequence. [Profile tests](../../tests/e2e/profiles.spec.ts) covered opt-in area use and editing the distance from 8 to 12 km on mobile. |

The first 24 API tests passed. Diff review showed the owner list had also inherited public query validation. Restored the owner list’s pagination-only schema and added a 422 assertion. The final run includes a separate multi-plan regression. The connection failure in the browser test was deliberately simulated. Coordinates, real-world distance and membership transactions were outside these checks.

# EFT-022 · Development server and MongoDB settings · 13 December 2026

- The original dev server returned 200 for the entry module and gym directory but 404 for filtered gym search. A fresh `npm run dev` returned 200 for the modules, readiness and search. A live Chrome check opened and reloaded the directory with two approved gyms and no Vite overlay or page exception. The original missing import was no longer reproducible.
- `npm run typecheck` initially flagged an overly narrow dictionary type for Node’s environment parser. Using its return type fixed the error. All workspaces passed.
- `npm test` passed 26 tests. The [configuration test](../../apps/api/tests/foundation.test.ts) covers a missing file, a quoted local example, explicit overrides, test isolation and sanitized errors. `npm run test:e2e` passed the build and all 12 Chrome tests.
- Git ignored the private root file. Vite returned 403 for a direct filesystem request to it. A search of the compiled frontend found no MongoDB URI scheme or variable name. No external database was tested.

# EFT-025 · Stage 2.6 API contract review

13 December 2026 · `npm run typecheck` passed and `npm test` passed 27 tests on disposable local MongoDB. The [foundation tests](../../apps/api/tests/foundation.test.ts) verify 404, 500 and startup 503 codes, unique request IDs, response privacy and masked internal errors. The [identity tests](../../apps/api/tests/identity.test.ts) check error codes, no-store responses, the JSON size limit and session token headers. The preceding source checkpoint passed 12 browser tests. The review changed tests and documentation only.

## MANUAL EVIDENCE REQUIRED

- [ ] Capture the implemented and proposed route distinction and status tracker in `EasyFitTrack/Codex-Evidence/02-Plan/EFT-025-contract.png`.
- [ ] Capture passing local totals in `EasyFitTrack/Codex-Evidence/04-Test/EFT-025-results.png`. Exclude credentials, headers and private paths. Keep a sanitized private session export if available.

# EFT-026 · Memberships · 13 December 2026

| Check | Result |
| --- | --- |
| `npm run typecheck` | Passed after narrowing the MongoDB status filter to validated values. |
| `npm test` | 34 passed. [Membership tests](../../apps/api/tests/memberships.test.ts) covered seven examples, multiple gyms, revoked grants, concurrent decisions, full payment, duplicate receipt protection, immutable terms, renewal, trial reuse, leap days and expiry at the exact end instant. |
| `npm run test:e2e` | Build and 15 Chrome tests passed. [Browser flows](../../tests/e2e/gyms.spec.ts) covered paid membership, a rejected shortfall of one paisa, free trial after expiry, trainer access and gym switching. |
| Local compiled demo | Launched in demo mode on port 3018. Chrome verified two active gyms for member4 and signed out. No external import or real payment. |

The first browser run passed 13 of 14 checks. A partial “Member” match also selected “My memberships”. The role switch now uses an exact link name. The first screenshot showed a stale amount warning after correction. The shared form now clears it on input and the browser test checks that behavior. The final run includes an additional free-trial journey. The new combined development script passed a syntax check. The existing Vite server occupied port 5173, so the live check used the compiled preview.

# EFT-028 · Personal workouts · 13 December 2026

| Check | Observed result |
| --- | --- |
| `npm run typecheck` | Passed for web, API and shared validation. |
| `npm test` | 39 passed. [Workout tests](../../apps/api/tests/workouts.test.ts) cover account isolation, logging after membership expiry, unknown exercises, incompatible measurements, invalid dates, retries and stable ordering of tied or backdated sessions. |
| `npm run test:e2e` | Build and 17 Chrome tests passed. [Personal journeys](../../tests/e2e/profiles.spec.ts) covered exercise search, adding and removing sets, role switching, refresh, cancellation and mobile layout. A simulated lost response after a successful save produced a single record on retry. |

The first Chrome run passed 16 of 17 tests. Keyboard selection of a second exercise timed out. The editor now loads the catalogue once per draft and shows search after it loads. The test checks the matching option before pressing Enter. The final run passed both workout journeys.

A live Chrome check on the local compiled demo at port 3019 opened the timed exercise editor as trainer2, cancelled the draft and signed out.

# EFT-030 · Nutrition and progress · 13 December 2026

| Check | Observed result |
| --- | --- |
| Source verification | Matched 11 food IDs and preparations against the [USDA SR Legacy CSV](https://fdc.nal.usda.gov/download-datasets/). A local Python comparison matched 44 nutrient amounts, 11 serving weights and the whole milk fluid-ounce weight. |
| `npm run typecheck` | All workspaces passed. |
| `npm test` | 44 passed. [Nutrition tests](../../apps/api/tests/nutrition.test.ts) include account isolation, stale sessions, manual targets, units, missing values, India midnight, retry keys and tied measurement dates. |
| `npm run test:e2e` | Build and 19 Chrome tests passed. [Personal journeys](../../tests/e2e/profiles.spec.ts) include a lost food response, dashboard switching, date filtering, milk preview, chart selection, refresh and 375 px layout checks. |
| Local compiled demo on port 3020 | Readiness returned ready, the account page returned 200 and a signed-out food request returned 401. |

Two API tests initially returned 201 on retries. Express had set the success code before awaiting the insert. Setting 201 only after a successful insert restored 200 for replays and 409 for conflicting keys. The first Chrome run timed out on the exact label lookup for the meal menu. The accessibility tree identified a combobox named Meal. The test now uses that role and name and verifies the saved totals. Independent accessibility review and the complete six-journey rehearsal are still pending.

# EFT-031 · Recruitment · 13 December 2026

Type checking passed. All four [targeted API tests](../../apps/api/tests/recruitment.test.ts) passed. The full `npm test` run passed 48 tests and `npm run test:e2e` built both apps and passed 20 Chrome tests. The checks covered stale grants, professional snapshots, verification rules, duplicate publication retries, competing submissions and decisions, shortlist preservation on reimport and terminal status. The [browser test](../../tests/e2e/gyms.spec.ts) checked the unverified trainer’s restricted vacancy, an open role, mobile application, owner shortlist, acceptance and switching to a pending gym.

# EFT-032 · Integration and reset · 13 December 2026

| Check | Observed outcome |
| --- | --- |
| `npm run typecheck` | Passed for the API, web app, shared schemas and browser suite. |
| `npm test` | 49 passed across eight files, including the disposable [database rehearsal](../../apps/api/tests/demo.test.ts) and [membership expiry regression](../../apps/api/tests/memberships.test.ts). |
| `npm run test:e2e` | Both builds succeeded and 21 local Chrome tests passed. The [linked run](../../tests/e2e/journeys.spec.ts) also passed in isolation. |
| Compiled local preview | Port 3021 returned ready, the owner hiring page returned 200 and signed-out vacancy access returned 401. |

### Linked rehearsal

A new fictional member logged a workout, a meal, manual targets and weight at home. An independent owner created Willow Lane Fitness and its plan. The member could not discover the gym before review. A reviewer approved it, the member requested its plan, and the owner confirmed the full payment after approval. The same member then created a trainer profile, applied and saw the [accepted decision](EFT-032-journeys.png). Returning to Member preserved all four personal records and active membership. The unrelated owner had neither the membership request nor the application.

The other suites check adverse cases, including private records, rejected submissions, overlapping requests, partial payment, restricted vacancies, duplicate applications and stale decisions. At the exact membership end instant the API denied gym access while retaining workouts, weight and nutrition.

### Data lifecycle and fixes

Repeated provisioning preserved the reference membership, profile edit, application decision, added weight and record counts. A fresh test replica restored the 15 accounts, four gyms, seven memberships, two vacancies, two applications and empty fitness logs. The same temporary login worked, the prior cookie failed and membership dates were rebuilt. No external database was reset.

The first independent browser TypeScript check found extensionless helper imports under NodeNext. Using explicit `.js` imports resolved those errors. Strict indexed access then exposed unchecked CSV fields. A shared loader now validates test rows without printing credentials. The root check includes [tests/tsconfig.json](../../tests/tsconfig.json).

No blocking failure remained in this run. Testing was local in Chrome with synthetic data. Independent review, broader device and accessibility checks, clean release setup and recovery remain open.

## MANUAL EVIDENCE REQUIRED

- [ ] Save the test totals and linked journey result as `EasyFitTrack/Codex-Evidence/04-Test/EFT-032-results.png`. Crop private paths, credentials and headers. Keep any supported sanitized session export in the same private folder.

# EFT-034 · Stage 4 release tests

13 December 2026 · macOS arm64 · Node 24.16.0 · npm 11.13.0 · MongoDB 8.2.11 · Local Chrome

### Installation and regression

The baseline was a fresh local Git clone of [Stage 3 revision f9ac52b](https://github.com/Vibush01/EasyFitz/commit/f9ac52b1e9069db94d5f53bff82b1ee4cbf83269). The checkout began without an environment file, private login sheet or installed dependencies. All application checks used synthetic identities and process-owned test databases.

| Check | Observed outcome |
| --- | --- |
| `npm ci --no-fund --no-audit` with a fresh npm cache | Installed 252 packages from the lockfile. |
| Clean baseline · `npm run typecheck`, `npm run test:e2e`, `npm test` | Type checks and both builds passed. 21 Chrome and 49 API tests passed, including the [six connected journeys](../../tests/e2e/journeys.spec.ts). Git reported a clean checkout. |
| First-use database check · `npm run test -w @easyfittrack/api -- tests/foundation.test.ts` | The baseline found a cached binary. Repeated with an empty temporary home and separate download directory. MongoDB 8.2.11 downloaded and all eight foundation tests passed. |
| Focused retest · `npm run test -w @easyfittrack/api -- tests/gyms.test.ts` | All nine gym tests passed after the session fix. |
| `npm run test:e2e -- tests/e2e/access.spec.ts --repeat-each=2 --workers=1` | All three browser regressions passed twice. |
| Final · `npm run typecheck`, `npm test`, `npm run test:e2e` | Applied the local source and test changes to the isolated installation. Type checks, both builds, 52 API tests and 24 Chrome tests passed. J1–J6 passed together again. |

### Reproduced defects and retests

| ID | Reproduction and impact | Resolution and proof |
| --- | --- | --- |
| S4-01 | A signed-in request with an older tab’s token returned 200 on the owner gym list, owner detail, reviewer queue, review detail and vacancy list. The current cookie still determined authorization. | [Shared session check](../../apps/api/src/middleware/security.ts) returns 403 with SESSION_CHANGED when a supplied token differs. [Tests](../../apps/api/tests/gyms.test.ts) check signed-out, omitted, current and stale token cases across 18 signed-in reads. |
| S4-02 | With one of two gym grants removed, refocusing the owner’s Hiring tab kept old applicants visible. New API requests to the revoked gym were already denied. | [Workspace](../../apps/web/src/features/auth/Account.tsx) rebuilds the owner panel on grant changes. The browser test simulates the updated identity and gym list. The [captured result](EFT-034-revoked.png) shows the previous queue cleared before a new selection. The database test revokes a real test grant and confirms the second branch and public listing remain available. |
| S4-03 | Delay the first identity read, switch members in a second tab, refocus the original workspace and release the old response. The earlier name replaced the new account’s name. | The [identity watcher](../../apps/web/src/features/auth/client.ts) cancels superseded requests. [Browser regressions](../../tests/e2e/access.spec.ts) cover the delayed response, membership history switching and logout. |

The [identity tests](../../apps/api/tests/identity.test.ts) also cover five public reads, missing write tokens on all 20 writes and signed-out requests with an anonymous token on the 18 writes that require login. Together with the 18 signed-in reads, these checks span the [43 documented routes](../../docs/api-contract.md).

The browser refreshes identity on focus. There is no real-time revocation notification to an idle open tab. This run covered local Chrome and disposable data. Independent access and accessibility review, other devices and final release verification are still pending.

## MANUAL EVIDENCE REQUIRED

- [ ] Save sanitized terminal totals and the linked journey result to `EasyFitTrack/Codex-Evidence/04-Test/EFT-034-results.png`.
- [ ] Save the task and visible model settings to `EasyFitTrack/Codex-Evidence/04-Test/EFT-034-session.png`. Keep any supported sanitized export in the same private folder. Exclude credentials, headers and private paths.

# EFT-035 · Development port conflict

13 December 2026. An older EasyFitTrack process on 5173 and 3001 reported ready but returned 404 for the newer vacancies route. A second launch previously failed before starting Express. With both defaults still occupied, `npm run dev:demo` selected 5174 and 3002. Direct and proxied readiness passed. A local Chrome test signed in as a synthetic trainer, opened Trainer jobs, found Floor Trainer and signed out. A write using the other frontend origin returned 403. `node --check scripts/dev.mjs` and `npm run typecheck` passed. The test used demo mode and left the private database configuration untouched.
