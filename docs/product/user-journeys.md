# Competition journeys and acceptance checks

The [linked browser test](../../tests/e2e/journeys.spec.ts) exercises J1–J6. See the [results and adverse cases](../../evidence/04-test/README.md#eft-032--integration-and-reset--13-december-2026). Use synthetic identities and two unrelated gyms. The first gym connects journeys 2–6. The second exposes missing authorization checks.

| ID | Journey | Expected result | Failure case to exercise |
| --- | --- | --- | --- |
| J1 | Register a member, choose home training, select goals, enter manual targets, log a workout, food and weight. Reopen the profile. | Summary and progress persist without a gym. Preferences can be edited. | Reject invalid quantities and prevent another user reading the log. |
| J2 | Open a business workspace, register a gym, add plans and submit verification. | Owner can edit a private draft. Submission reaches the reviewer. | No public listing or vacancy before verification. A second owner cannot edit the draft. |
| J3 | Review the pending application as a platform administrator and approve it. | Approved public fields become searchable. Private review evidence stays restricted. | Ordinary accounts cannot approve. A rejected submission stays private. |
| J4 | Search by chosen area, inspect a plan and request membership. | Applicant sees a pending request. Only the intended gym can review it. | An unrelated gym sees no application. Repeating the submission must not create duplicate active access. |
| J5 | Approve the request, then record full offline payment and activate. Reopen the member dashboard. | Approval alone gives no paid access. The correct dates, gym and plan appear after confirmation. | Reject partial payment and duplicate activation. Expiry stops gym services while J1 history persists. |
| J6 | Switch J1's account to trainer, complete a professional profile, find an eligible vacancy, apply and review it as owner. | Applicant sees the decision. Switching back preserves J1 history. | An unrelated owner cannot read the applicant. Enforce a vacancy's credential rule. |

## Deferred boundary checks

When these features enter scope, test grace access immediately before and after the agreed 15-day cutoff, consent withdrawal, trainer departure, branch transfer, offline record claims and duplicate reminder prevention. Verify that changing a personal plan copy leaves the delivered version and trainer template unchanged.

## Test approach

Use unit tests for calculations and state changes, API and database integration tests for authorization and persistence, and browser tests for connected journeys. Include keyboard, mobile and theme checks. Reproduce each defect before correcting it, run the regression suite and record exact results in [evidence](../../evidence/README.md).
