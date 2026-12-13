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
