# Competition API contract

**Stage 2.6 review · 13 December 2026.** The [architecture](backend-architecture.md) defines the trust boundaries. All paths use `/api/v1` except the two root health probes. The [demo journeys](product/user-journeys.md) use the implemented routes below.

| Journey | Implemented through Stage 3 Part 9 | Scope notes |
| --- | --- | --- |
| J1 | Identity, goals, preferences, trainer profile, workouts, weight, manual targets and meals | No additional routes for core personal tracking |
| J2–J3 | Gym drafts, plans, submission, review, rejection, correction and publication | No additional routes for the core verification flow |
| J4–J5 | Discovery, plan requests, decisions, full payment, activation and expiry | No further routes for the core membership flow |
| J6 | Trainer profile, switching, vacancies, applications and hiring decisions | Staff confirmation follows in IP-02 |

The baseline covers 43 method and path pairs including the probes. The local website follow-up adds three. The staff and chat follow-up adds ten, bringing the local total to 56.

## Request and response rules

- Use the same-origin session cookie. Fetch a CSRF token before the first write and refresh it on session rotation. Require `X-CSRF-Token` and an allowed origin on all writes, including login. Resolve the caller from the server session. Ignore the currently displayed dashboard when deciding permissions.
- Use Zod to reject unknown body keys, invalid IDs, unexpected query operators and out-of-range values. Responses expose opaque string IDs and UTC timestamps. Use integer paise for INR. A date-only filter covers a local calendar day in Asia/Kolkata for the demo.
- Return the documented object or `{items, nextCursor}` for lists, with 20 items by default and a limit of 50. Order by a deterministic key with ID as a tie-breaker. Return 200 for reads and successful changes, 201 for creation, 204 for logout. Use `Cache-Control: no-store` on private responses.
- Send write bodies as JSON. The [router](../apps/api/src/modules/identity/routes.ts) checks the session origin and token before parsing the body. Invalid write credentials can therefore return 403 before validation. The JSON parser has an 8 KiB limit.
- Gym, membership and recruitment lists accept `limit` (1–50) and `cursor` (a 24-digit hexadecimal ID). Results are in ascending ID order. Keep the same filters when sending the returned cursor. A null `nextCursor` ends the list.
- Every owner path checks current ownership of **that** gym before loading child records by both ID and gym. Public listings use an allowlist. Health fields, private verification notes and login data stay outside business and directory responses.

### Errors and recovery

API failures return `{error: {code, message, requestId}}`. Treat the code as the machine-readable result. Show the safe message and retain the request ID for support. Never collect cookies, credentials or request bodies in support reports. The readiness probe is separate and returns `{status: "unavailable"}` on 503.

| HTTP | Example codes from the running API | Client response |
| --- | --- | --- |
| 400 | `INVALID_BODY` | Correct malformed JSON or reduce its size. |
| 401 | `INVALID_CREDENTIALS`, `SIGN_IN_REQUIRED` | Correct the sign-in details or start a new session. |
| 403 | `CSRF`, `SESSION_CHANGED`, `PERSONAL_ONLY`, `FORBIDDEN` | Reload identity for a session change. Hide a forbidden action and never replay it automatically under another identity. |
| 404 | `NOT_FOUND` | Treat missing and out-of-scope records alike. Return to the authorized list. |
| 409 | `EMAIL_TAKEN`, `STALE_PROFILE`, `REUSED_KEY`, `CONFLICT` | Resolve the duplicate or reload the current revision. Ask for a new decision before overwriting edits. |
| 422 | `INVALID_QUERY`, `INVALID_PROFILE`, `INVALID_TRAINER`, `INVALID_INPUT` | Correct the submitted fields. Never let the client set a permission or an ownership field. |
| 429 | `RATE_LIMIT` | Wait the number of seconds in `Retry-After`. |
| 500 | `SERVER_ERROR` | Retain the request ID. Check the current record before retrying a write with an uncertain outcome. |
| 503 | `STARTING` | Wait for `/health/ready` before retrying a read. |

See the [error middleware](../apps/api/src/middleware/security.ts), [foundation tests](../apps/api/tests/foundation.test.ts) and [identity tests](../apps/api/tests/identity.test.ts). The codes above are representative. For example, invalid logout fields also use `INVALID_BODY` with 422.

## Foundation and profiles · Implemented · J1, J2, J6

Part 2 implements both health checks and the six auth routes below. Part 3 adds the four profile routes below. Part 8 provides manual targets separately. Registration accepts only `name` (2–60 characters), `email` (normalized, ending in .test) and `password` (12–128 characters). Login and registration share limits of eight attempts per normalized email and 60 per IP in one minute, local to one server. The local session expires after 30 minutes idle or 12 hours total. Only successful `GET /auth/me` and `GET /auth/workspaces/{view}` return the current token in the `X-CSRF-Token` response header. A login returns the rotated token in its JSON body. Use that token for subsequent writes, including logout. A signed-in read may omit the token. If supplied, it must match the current session or the API returns 403 with `SESSION_CHANGED`. This keeps an older tab from loading a different account’s data. The browser rechecks identity on focus, discards superseded checks and reloads the owner panel when the set of managed gyms changes. Login and logout send a same-origin notification where BroadcastChannel is available. Other windows clear private views before rechecking with the API. The signal contains no identity or credentials. A failed operation is never replayed under the new session.

For a fresh browser, call `GET /auth/csrf`, keep the session cookie and send the returned token in the header for registration or login. Registration leaves the browser signed out. A successful login replaces the anonymous session. Logout clears the cookie. Failed authentication requires a new sign-in when the session expires or the account loses access.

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

## Gyms and verification · Implemented · J2, J3, J4

Part 5 extends the public collection. `GET /api/v1/gyms?area=park&maxPricePaise=120000` returns approved listings with at least one plan costing ₹1,200 or less. Filters combine before cursor pagination.

- Optional `name` and `area` each accept 1–80 trimmed characters. Case-insensitive partial matches treat punctuation literally and allow flexible whitespace between words.
- Optional `maxPricePaise` accepts 1–9 decimal digits from 0 to 100,000,000 inclusive. Zero matches a free plan. `startingPricePaise` is the minimum across the published plans. The detail view returns every approved plan.
- Invalid or repeated search fields and unsupported keys return 422. Only the approved snapshot participates, even while a new revision is pending. Searches require no account. The browser applies a saved area only on request. Search terms appear in the URL, so use fictional areas. Distance stays private and does not affect matching.

The UI sends an optional UUID `Idempotency-Key` per new gym form, scoped to the signed-in account. The first creation returns 201. Reusing the key with the current name, area and description returns the existing draft data with 200 if the grant is active. Different details return 409 and a revoked grant returns 404. Owner lists and review queues accept cursor and limit. The queue status filter accepts pending, approved or rejected.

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

### Verification transitions

| Current state | Authorized action | Result |
| --- | --- | --- |
| New | Personal account creates gym | Private `draft` at revision 1 and an owner grant |
| Draft, rejected or approved | Owner edits details or adds a plan at the current revision | Increment revision, return to `draft`, retain any previous publication |
| Draft or rejected with a plan | Owner submits evidence for the current revision | Freeze a `pending` review and prevent owner edits |
| Pending | Independent reviewer approves the submitted revision | Publish exactly that snapshot and mark it `approved` |
| Pending | Independent reviewer rejects with a reason | Mark it `rejected`, advance the draft revision and retain any previous publication |

A reviewer cannot decide their own submission or one for a gym they control. Only one competing decision can succeed. A rejection response identifies the reviewed revision. Reload the owner detail for the new revision before resubmission. See [gym tests](../apps/api/tests/gyms.test.ts).

## Memberships · Implemented · J4, J5

| Method and path | Access and input | Success result |
| --- | --- | --- |
| POST /gyms/{gym}/memberships | Personal account, planId and displayed planRevision | Own request and terms snapshot. A changed offer requires renewed confirmation. |
| GET /me/memberships | Personal account | Own current and historical records with gym, plan, price, status and applicable dates |
| GET /owner/gyms/{gym}/memberships | Owner, optional status filter | Scoped queue with member display name, request ID, plan terms, status and dates |
| POST /owner/gyms/{gym}/memberships/{id}/decision | Owner, approve or reject | Reject, await full payment, or activate a free trial |
| POST /owner/gyms/{gym}/memberships/{id}/payment | Owner, amountPaise, method, client-generated paymentId | Confirm full offline payment and return the active record with payment ID and dates |

### Request, decision and payment

Local demo contract for [Q5](../BACKLOG.md) and REQ-056–059, 085. The following examples illustrate the wire format for a fictional 30-day plan priced at ₹1,200. The IDs are illustrative. No payment is sent to a provider.

| Step | Example JSON body | Preconditions and result |
| --- | --- | --- |
| Request | `{"planId":"000000000000000000000001","planRevision":1}` | Derive the applicant from the session. Find this plan in the selected gym’s published snapshot. Return 201 with a new `requested` record. |
| Decide | `{"decision":"approve"}` or `{"decision":"reject"}` | Authorize the gym grant and load the membership within that gym. Only `requested` can change. Return 200 with `rejected`, `awaitingPayment` for a paid plan, or `active` for a free plan. |
| Confirm | `{"amountPaise":120000,"method":"cash","paymentId":"ab3a7e81-46b6-48d8-b7ed-5f3bdf7fc3a4"}` | Require the gym owner, `awaitingPayment`, a UUID and the exact agreed amount. Return 200 with activation dates and the payment ID. Methods are `cash`, `upi`, `card` and `bankTransfer`. |

Store the membership ID, applicant, gym, immutable plan terms, request time and state. Record decision actor and time, then payment actor, time, method, ID and amount on confirmation. Derive all timestamps and actor IDs on the server. Return only the member’s own history to the member. Add a display name for the scoped owner queue. Keep contact details, fitness data, login fields and review evidence out of both views.

| Boundary case | Response and invariant |
| --- | --- |
| Wrong gym, unpublished plan or missing membership | 404 with no data from another gym. A missing grant must never disclose the membership. |
| Invalid fields or incomplete, partial or excess payment | 422 with no change to the record. A free plan has no payment step. |
| Changed offer on request, second open request or conflicting decision | 409. Refresh the offer or record. Preserve accepted terms after submission. |
| Lost response after payment | Reuse the same payment ID and body on the same membership. Matching retry returns the original confirmation without moving dates. A conflicting payload or second payment ID returns 409. |
| Two concurrent requests or confirmations | Enforce a unique open membership per person and gym and a conditional write for activation. One record may activate once. |

### Dates and access

A request stays open while requested or awaiting payment. A member may hold active memberships at independent gyms. Close an elapsed record before accepting a new request at that gym. Preserve rejected and expired records in history.

Start a paid term when the owner confirms full payment and a free term on approval. Write the confirmation and activation dates atomically. Count fixed days for day plans. For calendar months preserve local time and clamp to the last valid day. For example, 31 January 2027 plus one month ends on 28 February 2027.

Treat the start as inclusive and the end as exclusive. Return `expired` at the end instant even if a stored status is stale. The future 15-day chat and ticket window gives no additional gym access. Personal tracking continues.

Use Asia/Kolkata for calendar rules and UTC for stored instants. For a 30-day term starting at `2026-12-13T04:30:00Z`, access is valid at `2027-01-12T04:29:59.999Z` and expires at `2027-01-12T04:30:00Z`. A retry cannot restore expired access. Test with a controlled clock and the [seven synthetic membership examples](demo/roster.json). Only one activated zero-price trial is allowed per person per gym. A rejected trial does not consume the opportunity. Renew by requesting a new published plan after expiry. Owners cannot apply to a gym they currently manage. Refunds and receipt uploads are outside the demo.

The owner queue accepts `status` of `requested`, `awaitingPayment`, `active`, `expired` or `rejected`. Active and expired filters evaluate the clock at read time. Personal and owner views include `id`, `gymId`, `gymName`, `plan`, `requestedAt`, `status` and the server’s `access` decision. When available they include `decidedAt`, `startsAt`, `endsAt` and `payment` with the confirmed terms and timestamp. Only owners receive `memberName`. The [routes](../apps/api/src/modules/memberships/routes.ts) use the [shared inputs](../packages/profiles/gyms.ts).

## Personal workouts · Implemented · J1

| Method and path | Access and input | Success result |
| --- | --- | --- |
| GET /exercises | Personal account, optional literal search term `q` | Exercise IDs, names and tracking type |
| POST /me/workouts | Personal account, performedAt, exercises with IDs and sets | Saved session. Accept positive reps with optional nonnegative kg or positive duration in seconds according to exercise type. |
| GET /me/workouts | Personal account | Own dated workout history with recorded sets |
The [workout routes](../apps/api/src/modules/workouts/routes.ts) use the session user for every lookup. No membership or gym grant is required. Administrators receive 403. Owners and trainers have only their own personal records. Query or body fields that try to specify an account are rejected.

- The [shared library](../packages/profiles/workouts.ts) supplies 18 exercise IDs. The API applies case-insensitive substring matching to the exercise name. The UI also ignores spaces and hyphens. Both list routes support `limit` (default 20, maximum 50) and the returned `cursor`. The exercise cursor is a library ID. History is newest first by performance time, then descending ID. The history cursor must identify a workout belonging to the current account.
- Submit a completed ISO timestamp with time zone and 1–12 different exercises. Each has 1–20 sets, up to 60 sets in total. Repetition sets take 1–10,000 whole reps and optionally 0–10,000 kg. Timed sets take 1–86,400 whole seconds. These are demo input limits. Unknown IDs, future times, extra fields and mixed measurement types return 422.
- The server snapshots the exercise ID, name, tracking type and sets. It returns only `id`, `performedAt` and `exercises`. The editor sends a UUID `Idempotency-Key` for each new draft. The first save returns 201. Repeating the same session with the same key returns 200 and its original ID. A different payload under the same account and key returns 409.

Example body for `POST /api/v1/me/workouts`

```json
{
  "performedAt": "2026-12-12T12:30:00+05:30",
  "exercises": [
    { "exerciseId": "squat", "sets": [{ "reps": 12 }, { "reps": 8, "kg": 12.5 }] },
    { "exerciseId": "plank", "sets": [{ "seconds": 45 }] }
  ]
}
```

## Weight and nutrition · Implemented · J1

| Method and path | Access and input | Success result |
| --- | --- | --- |
| POST /me/weights | Personal account, measuredAt and positive kg | Own dated measurement |
| GET /me/weights | Personal account | Own measurements for chart and table |
| GET /foods | Personal account, optional literal search term `q` | Food IDs, source, nutrient basis and supported units |
| POST /me/meals | Personal account, foodId, positive quantity, unit, category and eatenAt | Entry with a source and nutrient snapshot. Reject unsupported conversions. |
| PUT /me/nutrition/targets | Personal account, manual daily calories and protein, carbohydrate and fat amounts in grams | Replace that user’s daily targets. Require finite nonnegative quantities and reject user IDs or calculated recommendations. |
| GET /me/nutrition | Personal account, date | Day's entries, calories, protein, carbohydrates and fat totals, and current manual targets |

All six routes require a personal session and reject reviewers. Ownership comes from the session. Both POSTs accept a UUID `Idempotency-Key` scoped to the account and entry type. An identical retry returns 200 with the saved entry, a conflicting retry returns 409 and creation returns 201. Supply an ISO timestamp with offset no later than server time. Food and weight lists use `limit` (1–50, default 20) and `cursor`. Weights sort by measurement time then ID descending.

Use `date=YYYY-MM-DD` for the India calendar day. The interval includes midnight and excludes the next midnight. The response contains `entries`, `totals` and the current `targets` or null. Nutrient keys are `calories` (kcal), `protein`, `carbs` and `fat` (g). A missing nutrient yields a null total for that nutrient. An empty day has zero totals. Meal categories are Breakfast, Lunch, Dinner, Snack, Pre-workout and Post-workout. See [shared validation](../packages/profiles/nutrition.ts).

Use `g`, `kg`, `serving` or, where supported, `mL` and `L`. Use grams and millilitres as separate base units. Convert kg to g and litres to mL within the same dimension. Servings require a food-specific quantity. Use a recorded density for cross-dimension conversion. Sum unrounded nutrient values, then round for display. Use an explicit missing value when source data is incomplete.

## Hiring · Implemented · J6

| Method and path | Access and input | Success result |
| --- | --- | --- |
| POST /owner/gyms/{gym}/vacancies | Owner of verified gym, title, description and verifiedOnly | Published vacancy |
| GET /vacancies | Signed in, optional gym filter | Open jobs with gym, title, description and credential rule |
| POST /vacancies/{vacancy}/applications | Eligible trainer, optional message | Submitted application tied to the session's trainer profile and vacancy |
| GET /me/applications | Trainer | Own submissions, gym, job title and current status |
| GET /owner/gyms/{gym}/applications | Owner, optional vacancy filter | Applicants, relevant professional details and status for this gym |
| POST /owner/gyms/{gym}/applications/{id}/decision | Owner, shortlisted, accepted or rejected | Updated status visible to applicant |

Enforce one application per trainer and vacancy. Reject ineligible applicants before insertion. Allow submitted → shortlisted, accepted or rejected. Allow shortlisted → accepted or rejected. Reject repeated or terminal decisions with 409. A decision requires an active grant for the gym owning the vacancy. Hiring decisions alone confer no staff permissions.

The [recruitment inputs](../packages/profiles/recruitment.ts) require a 2–80 character title, a 10–600 character description and a boolean `verifiedOnly`. An optional UUID `Idempotency-Key` on vacancy creation returns the original vacancy on an identical retry and 409 for a different payload. Filter the vacancy list by `gym` and an owner queue by `vacancy`. Both filters take a gym or vacancy ID. The owner gym list includes `publishedRevision` when approved content exists. The last published listing stays in use during private edits.

Application bodies accept an optional `message` of up to 400 characters. The server derives the trainer and employer. A submitted snapshot shares only the trainer’s name, summary, experience, specializations, verification flag and message with that gym. The owner submits `{"decision":"shortlisted"}`, `{"decision":"accepted"}` or `{"decision":"rejected"}`. A missing trainer profile or required verification returns 403. An inaccessible gym or application returns 404. A duplicate submission or invalid transition returns 409. Reload the relevant queue before another decision.

## Website contact · Local follow-up

[Shared fields](../packages/profiles/contact.ts) · [Routes](../apps/api/src/modules/contact/routes.ts) · [Checks](../apps/api/tests/contact.test.ts)

| Route | Access and input | Result |
| --- | --- | --- |
| POST /contact | Public with session CSRF and origin. Name, fictional .test email, category, subject, message, source page and submissionId UUID. Ten attempts per IP per minute. | 204 with no message details. Identical retries return 204. A changed payload under the same ID returns 409. |
| GET /admin/contacts | Current platform reviewer. Optional status (open by default or resolved), category and cursor. | Up to 20 entries in descending ID order and nextCursor. Includes sender fields, content, source, createdAt and resolvedAt. |
| POST /admin/contacts/{id}/resolve | Current platform reviewer, no parameters beyond the ID, no body required. | 204. Atomically stamp resolution time and reviewer on an open record. Missing or already resolved returns 409. |

Source and sender details are unverified visitor input. They grant no access. The inbox excludes internal reviewer and retry identifiers. The demo sends no emails. Refresh the inbox to see new submissions.

## Private gym chat and staff · IP-02

The [staff actions](../apps/api/src/modules/recruitment/staff.ts) require an accepted application. Both application lists include the latest `staff` record with `id` and `status` when one exists. Staff status is independent of owner permissions.

| Method and path | Input and effect |
| --- | --- |
| POST /owner/gyms/{gym}/applications/{id}/staff | Current owner of this published gym. Send `{action: "invite", previous: null}` for the first invitation or the last closed record ID as `previous` for a new offer. Send `{action, id}` to cancel an invitation or end active employment with `cancel` or `end`. |
| POST /me/applications/{id}/staff | The applicant sends `{action, id}` with `confirm`, `decline` or `end` and the exact staff record ID. A stale transition returns 409. |

All [chat routes](../apps/api/src/modules/chat/routes.ts) take `view=member|trainer|owner` and, except for the gym list, `gym=<id>`. The browser sends the current CSRF header on all requests. It is required for writes and the live stream. An invalid session returns 401, a stale session token or reviewer request 403, an unavailable relationship 404 and invalid input 422. The [shared types](../packages/profiles/chat.ts) describe every response.

| Method and path | Input and effect |
| --- | --- |
| GET /chat/gyms | Array of eligible gym IDs and names, read-only flag and next membership boundary where applicable. |
| GET /chat/contacts | Paged writable contacts with ID, display name, role and opaque access version. |
| GET /chat/threads | Paged conversation summaries ordered by visible activity. Includes thread ID, contact, preview, update time, unread count, write flag and boundary. |
| POST /chat/threads | Give the contact’s `recipient` ID and `role` with `text`, `requestId` and `version`. Saves the first message or appends to the same conversation. |
| GET /chat/threads/{id}/messages | Include `version`. Optionally specify `limit` and one exclusive sequence cursor, `before` or `after`. Returns `{items, more}` in chronological order. The initial page contains the most recent messages. |
| POST /chat/threads/{id}/messages | Send `text`, `requestId` and `version` from the current conversation. Both send routes return `{thread, message}`. |
| POST /chat/threads/{id}/read | Send `version` and a visible message’s `sequence`. Only advances the caller’s position. |
| GET /chat/events | Same-origin Fetch event stream. Signals are `ready`, `refresh`, `unavailable` or `session`. Refetch authorized data on connection and refresh. Discard state on loss of access. |

Messages contain 1–1,000 trimmed plain text characters. Reuse the same request UUID after a lost response. Replaying the same authorized send returns 200. Conflicting reuse returns 409. Limit sends to 60 attempts per person per minute and streams to five per account. Passive reads, read markers and heartbeats leave session deadlines unchanged.

For a member and trainer the [15-day timeline](chat-implementation-plan.md#expiry-timeline) applies to both sides. Each staff tenure and uninterrupted series of activated terms defines the visible history. Work chat uses the owner's active grant and the trainer's current tenure. The server rejects stale versions. Earlier data stays inaccessible across late rejoining or rehiring. This local demo uses a single API process and a disposable replica.
