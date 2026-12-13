# Competition API contract

**For implementation review · 13 December 2026.** The [architecture](backend-architecture.md) defines the trust boundaries. These proposed JSON routes support the [six demo journeys](product/user-journeys.md). All paths below use the prefix `/api/v1`. The two service probes alone use root paths.

## Request and response rules

- Use the same-origin session cookie. Fetch a CSRF token before the first write and refresh it on session rotation. Require `X-CSRF-Token` and an allowed origin on all writes, including login. Resolve the caller from the server session. Ignore the currently displayed dashboard when deciding permissions.
- Use Zod to reject unknown body keys, invalid IDs, unexpected query operators and out-of-range values. Responses expose opaque string IDs and UTC timestamps. Use integer paise for INR. A date-only filter covers a local calendar day in Asia/Kolkata for the demo.
- Return the documented object or `{items, nextCursor}` for lists, with 20 items by default and a limit of 50. Order by a deterministic key with ID as a tie-breaker. Return 200 for reads and successful changes, 201 for creation, 204 for logout. Use `Cache-Control: no-store` on private responses.
- Errors use `{error: {code, message, fields?, requestId}}`. Use 400 for malformed input, 401 for missing or expired authentication, 403 for a forbidden action or invalid CSRF token, 404 for absent or out-of-scope objects, 409 for a stale version, duplicate or conflicting transition, 422 for failed value validation and 429 for throttling. Mask unexpected failures behind 500 and the request ID.
- Every owner path checks current ownership of **that** gym before loading child records by both ID and gym. Public listings use an allowlist. Health fields, private verification notes and login data stay outside business and directory responses.

## Foundation and profiles · J1, J2, J6

Part 2 implements both health checks and the six auth routes below. Part 3 adds the four profile routes below. Manual nutrition targets are deferred to Part 8. Registration accepts only `name` (2–60 characters), `email` (normalized, ending in .test) and `password` (12–128 characters). Login and registration share limits of eight attempts per normalized email and 60 per IP in one minute, local to one server. The local session expires after 30 minutes idle or 12 hours total. Protected reads also return the current CSRF token in the X-CSRF-Token response header for logout.

| Method and path | Access and input | Success result |
| --- | --- | --- |
| GET /health/live | Public, root path | Process status |
| GET /health/ready | Public, root path | Ready when database and required indexes are available, otherwise 503 |
| GET /auth/csrf | Public, create or reuse session | Session-bound token |
| POST /auth/register | Synthetic name, email and password. Reserve roster IDs for the importer. | Personal account ID. Sign in next. |
| POST /auth/login | Email, password | Rotate session. Return ID, display name, available views and renewed CSRF token. |
| GET /auth/me | Signed in | Current identity and available views, including authorized gym IDs |
| GET /auth/workspaces/{view} | Signed in with that view | Same identity as /auth/me. Other views return 403. Business records require an independent grant. |
| POST /auth/logout | Signed in | Destroy session and clear cookie |
| GET /me/profile | Personal account | Fitness preferences or null before setup |
| PATCH /me/profile | Personal account. Validated partial update, complete preferences on first save | Saved profile. Primary goal belongs to the selected goals. Clear inactive location preferences when opting out. |
| GET /me/trainer | Personal account | Own professional profile, including read-only verification status, or null |
| PUT /me/trainer | Professional summary, experience, specializations and optional gym job interest | Create or replace own editable trainer fields. Preserve verification and existing member history. |

The [shared schema](../packages/profiles/index.ts) defines the accepted options. Both forms use the current session identity. Administrators receive 403. Query parameters, identity overrides, role fields and verification input are rejected. Profile responses exclude login details and internal identifiers.

- Fitness preferences include `goals`, `primaryGoal`, `experience`, `setting`, optional `equipment` and `gymIntent`. Only Find a gym uses `area` (2–80 characters) and `radiusKm` (whole kilometres from 1 to 100). Other choices remove both fields on save. A membership answer records a preference only.
- Trainer input includes `summary` (10–400 characters), `yearsExperience` (whole years from 0 to 80), `specializations` and `seekingGymWork` (defaults to false). Creation returns 201 and edits return 200. A unique user reference prevents duplicate profiles. Verification defaults to false and edits preserve it.

## Gyms and verification · J2, J3, J4

Part 5 extends the public collection. `GET /api/v1/gyms?area=park&maxPricePaise=120000` returns approved listings with at least one plan costing ₹1,200 or less. Filters combine before cursor pagination.

- Optional `name` and `area` each accept 1–80 trimmed characters. Case-insensitive partial matches treat punctuation literally and allow flexible whitespace between words.
- Optional `maxPricePaise` accepts 1–9 decimal digits from 0 to 100,000,000 inclusive. Zero matches a free plan. `startingPricePaise` is the minimum across the published plans. The detail view returns every approved plan.
- Invalid or repeated search fields and unsupported keys return 422. Only the approved snapshot participates, even while a new revision is pending. Searches require no account. The browser applies a saved area only on request. Search terms appear in the URL, so use fictional areas. Distance stays private and does not affect matching.

The UI sends a unique Idempotency-Key per new gym form, scoped to the signed-in account. Retrying a creation with the same key and details returns the existing gym. Owner lists and review queues accept cursor and limit. The queue status filter accepts pending, approved or rejected.

All owner writes on existing gyms include the displayed integer `revision`. New plans accept `durationUnit` of days (3–365) or months (1–12), a whole `durationValue`, a title and an integer `pricePaise` from 0 to 100,000,000. The zero price represents a free plan. Plans are embedded in each draft and frozen with its review snapshot. A gym needs one plan to submit. See the [input definitions](../packages/profiles/gyms.ts).

Evidence uses `evidenceType` of `reference` or `siteCheck` with an `evidence` string. Use DEMO- followed by 2–40 uppercase letters, digits or hyphens, or a 10–400 character fictional visit note. The review detail endpoint restricts this information to reviewers. Decisions accept `approve` or `reject` and the submitted revision. Rejection requires a reason and advances the draft revision to allow a corrected submission. A second decision returns 409.

| Method and path | Access and input | Success result |
| --- | --- | --- |
| POST /gyms | Personal account, name, area, description | Private draft with owner grant and revision |
| GET /owner/gyms | Personal account | Workspaces the caller can manage |
| GET /owner/gyms/{gym} | Owner | Private workspace, current revision, plans and review status |
| PATCH /owner/gyms/{gym} | Owner, expected revision and changed listing fields | Updated private draft. Preserve the published snapshot until review. |
| POST /owner/gyms/{gym}/plans | Owner, title, duration value and unit, pricePaise | Versioned plan scoped to gym. Public visibility requires approval. |
| POST /owner/gyms/{gym}/reviews | Owner, revision, evidence type and fictional reference or alternative site-check notes | Pending review for a snapshot of the listing and plans |
| GET /admin/reviews | Reviewer, optional status filter | Review queue with gym name, ID, revision and submission time |
| GET /admin/reviews/{review} | Reviewer | Submitted fields and private synthetic evidence |
| POST /admin/reviews/{review}/decision | Independent reviewer, revision, decision, reason for rejection | Approved snapshot becomes public or owner receives rejection reason. Reject stale or repeated decisions. |
| GET /gyms | Public, optional name, area and maximum plan price | Verified listings matching the filters. Return ID, name, area and starting price. |
| GET /gyms/{gym} | Public | Approved public listing and available plan IDs, revisions, prices and durations |

Keep one pending review per gym. Freeze the submitted draft while review is pending. After rejection, allow corrections and resubmission. Show a saved radius as a preference. The fictional areas support area matching without implying measured distances.

## Memberships · J4, J5

| Method and path | Access and input | Success result |
| --- | --- | --- |
| POST /gyms/{gym}/memberships | Personal account, planId and displayed planRevision | Own request and terms snapshot. A changed offer requires renewed confirmation. |
| GET /me/memberships | Personal account | Own current and historical records with gym, plan, price, status and applicable dates |
| GET /owner/gyms/{gym}/memberships | Owner, optional status filter | Scoped queue with member display name, request ID, plan terms, status and dates |
| POST /owner/gyms/{gym}/memberships/{id}/decision | Owner, approve or reject | Reject, await full payment, or activate a free trial |
| POST /owner/gyms/{gym}/memberships/{id}/payment | Owner, amountPaise, method, client-generated paymentId | Confirm full offline payment and return the active record with payment ID and dates |

Proposed demo rules for REQ-056 through REQ-059 and REQ-085:

1. Enforce a single open or active request per user and gym. A user can join two distinct gyms. Close an elapsed record before accepting a new request. A rejected record stays in history.
2. Paid plans move from `requested` to `awaitingPayment` to `active`. Reject amounts different from the snapshot. The server writes the actor, time, full amount, payment ID and activation dates together. A repeated matching payment ID and payload for that membership returns the original result. A conflicting retry returns 409.
3. A free three-day trial activates on approval. Count fixed days for day plans, including the roster's 30-day plans. Add calendar months for monthly plans, clamping to the last valid date while preserving local time. A 31 January 2027 start plus one month ends on 28 February 2027. Validity covers the start instant and excludes the end instant.
4. Return `expired` as soon as the end instant is reached, even with a stale stored flag. The future 15-day chat and ticket window grants zero additional gym access. Personal tracking continues.

## Personal fitness and nutrition · J1

| Method and path | Access and input | Success result |
| --- | --- | --- |
| GET /exercises | Signed in, optional search term | Exercise IDs, names and tracking type |
| POST /me/workouts | Personal account, performedAt, exercises with IDs and sets | Saved session. Accept positive reps with optional nonnegative kg or positive duration in seconds according to exercise type. |
| GET /me/workouts | Personal account | Own dated workout history with recorded sets |
| POST /me/weights | Personal account, measuredAt and positive kg | Own dated measurement |
| GET /me/weights | Personal account | Own measurements for chart and table |
| GET /foods | Signed in, optional search term | Food IDs, source, nutrient basis and supported units |
| POST /me/meals | Personal account, foodId, positive quantity, unit, category and eatenAt | Entry with a source and nutrient snapshot. Reject unsupported conversions. |
| GET /me/nutrition | Personal account, date | Day's entries, calories, protein, carbohydrates and fat totals, and current manual targets |

Use grams and millilitres as separate base units. Convert kg to g and litres to mL within the same dimension. Servings require a food-specific quantity. Use a recorded density for cross-dimension conversion. Sum unrounded nutrient values, then round for display. Use an explicit missing value when source data is incomplete.

## Hiring · J6

| Method and path | Access and input | Success result |
| --- | --- | --- |
| POST /owner/gyms/{gym}/vacancies | Owner of verified gym, title, description and verifiedOnly | Published vacancy |
| GET /vacancies | Signed in, optional gym filter | Open jobs with gym, title, description and credential rule |
| POST /vacancies/{vacancy}/applications | Eligible trainer, optional message | Submitted application tied to the session's trainer profile and vacancy |
| GET /me/applications | Trainer | Own submissions, gym, job title and current status |
| GET /owner/gyms/{gym}/applications | Owner, optional vacancy filter | Applicants, relevant professional details and status for this gym |
| POST /owner/gyms/{gym}/applications/{id}/decision | Owner, shortlisted, accepted or rejected | Updated status visible to applicant |

Enforce one application per trainer and vacancy. Reject ineligible applicants before insertion. Allow decisions from submitted or shortlisted and treat accepted and rejected as terminal. Hiring decisions alone confer no staff permissions.
