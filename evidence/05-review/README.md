# Stage 5 · Code, privacy and accessibility review

**EFT-036 · 13 December 2026 · Reviewer — Codex**

This was a separate review pass on the local Stage 4 working tree, including the launcher fix. It used fictional accounts, a disposable MongoDB replica and local Google Chrome. The review combined source inspection with new browser observations and a database test independent of the UI. No separate human review, screen reader evaluation or formal accessibility certification is claimed.

## Access and privacy

- Traced an authenticated request from [session validation](../../apps/api/src/middleware/security.ts) through [current roles and grants](../../apps/api/src/modules/identity/access.ts), [gym operations](../../apps/api/src/modules/gyms/routes.ts), [membership decisions](../../apps/api/src/modules/memberships/routes.ts) and [recruitment](../../apps/api/src/modules/recruitment/routes.ts). An owner operation needs a current grant for that gym. The directory returns published fields, and reviewer access does not grant general access to fitness logs.
- Rechecked the [three Stage 4 fixes](../04-test/README.md#eft-034--stage-4-release-tests). The suite covers stale session headers, a delayed account response, switching accounts and revoking one branch. The browser simulates the branch list change. The [database tests](../../apps/api/tests/gyms.test.ts) modify real grants in a disposable database.
- Added a second case with two simultaneous sessions for the same owner. Revoking the last grant removed the owner view from both, emptied both gym lists and denied reading and editing the draft. The original area was unchanged and both personal workspaces remained available.

## Reproduced findings and retests

| Finding | Reproduction and impact | Fix and observed result |
| --- | --- | --- |
| S5-01 · High · J1, J3 | Open a member's weight form, then sign out in a second window. Without refocusing, the first window retained the form and identity. The original API session had already ended. | The [client](../../apps/web/src/features/auth/client.ts) signals login and logout across same-origin windows, clears private views and rechecks identity. It also handles session errors and restored browser pages. The [regression](../../tests/e2e/review.spec.ts) held the identity response open. The form disappeared before the response, then the window returned to login. A separate check removed the reviewer cookie and refreshed the queue. The submission cleared. |
| S5-02 · Medium · J1–J3, J6 | Press Enter on My nutrition, Log weight or a pending review. Focus fell back to the document body. The browser title stayed the same across workspaces. | Added page and section titles, a keyboard skip button, named dashboard regions and focus on newly opened fields or review controls. Tab now reaches the date field and weight action from the corresponding sections. The rejection form focuses its reason field. [Keyboard capture](EFT-036-keyboard.png) |
| S5-03 · Medium · J1, J6 | At 320 CSS pixels wide, the trainer icon was 872 pixels above the Create trainer profile button. A mobile home-card rule also applied on the member dashboard. | [Scoped positioning](../../apps/web/src/styles.css) to workspace cards. The browser checks all four icon edges against its button. [Mobile button capture](EFT-036-mobile.png) |
| S5-04 · Medium · Form readability | The registration field border against its card measured 1.30:1 in dark mode and 1.37:1 in light mode. A first fix passed registration but a more specific rule still overrode the border in the personal trackers. | Applied the control color directly in the [shared styles](../../apps/web/src/styles.css), [profile fields](../../apps/web/src/features/profiles/profiles.css) and [gym selectors](../../apps/web/src/features/gyms/business.css). Registration now measures 4.35:1 and 4.12:1 respectively. Added checks for the tracker fields and reviewer controls. |

## Verification

| Command or method | Result |
| --- | --- |
| `npm run typecheck` | Passed across the workspaces and browser tests. |
| `npm test` | 53 tests passed across eight files. |
| `npm run test:e2e -- tests/e2e/access.spec.ts tests/e2e/review.spec.ts --workers=1` | Six focused checks passed. The fallback test runs without BroadcastChannel. The delayed identity test also verifies account replacement before refocus. |
| `npm run test:e2e` | Both builds and 27 Chrome tests passed, including all 15 sign-ins and [J1–J6](../../tests/e2e/journeys.spec.ts). The full run passed again after the form styles and checks were extended. |
| Separate Playwright layout inspection on port 3025 | 14 screens × two themes × five layouts. No measured horizontal page overflow or controls outside the viewport beyond a two-pixel tolerance. The final pass also checked field border colors. |

The layout pass covered Home, directory, plans, registration, member profile, workout editor, daily nutrition, weight editor, owner details, hiring, memberships, trainer jobs, review queue and rejection form. It used 320, 375, 768 and 1280 pixel widths plus 1280 with CSS zoom set to 2. This was a one-off measurement. The automated check in [review.spec.ts](../../tests/e2e/review.spec.ts) covers a smaller repeatable sample with accessible names, headings, focus, reduced motion and contrast checks. The two screenshots come from that test. An initial full-height mobile capture repeated content and was excluded. The replacement captures the affected button directly.

## Limits and release handoff

The signal contains only an instruction to refresh. No name, token or data record is broadcast or persisted in browser storage. In browsers without BroadcastChannel, refocusing still refreshes access. Server-side grant changes are checked on requests and reflected on workspace refresh or focus. An idle screen does not receive live grant notifications. The review covers the synthetic local Chrome demo. Physical devices, other browsers and assistive technology remain unverified. See [Stage 6](../../PLANS.md#eight-stage-status) for the documentation handoff.

## MANUAL EVIDENCE REQUIRED

- [ ] In the private Drive folder `EasyFitTrack/Codex-Evidence/05-Review/`, save the inspected [light keyboard screenshot](EFT-036-keyboard.png) as `EFT-036-keyboard.png` and the [dark mobile button](EFT-036-mobile.png) as `EFT-036-mobile.png`.
- [ ] Save the type check result, API total, browser total and linked journey result as `EFT-036-results.png`. Crop paths and omit credentials, session data and private records.
- [ ] If a sanitized session export is supported, save the review excerpt as `EFT-036-review.md` there. No upload or export has been made.

[Evidence index](../evidence-index.md)
