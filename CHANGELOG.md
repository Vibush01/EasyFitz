# Change log

## 2026-12-19 · Chat interface

- Refined the split inbox and conversation panels for desktop and the single-pane layout for phones. Added trainer inbox filters for members and owners and a labeled Send button.

## 2026-12-18 · Private gym chat

- Added staff invitations, trainer confirmation and departure to Hiring and My applications. Acceptance alone leaves permissions unchanged.
- Added live one-to-one chat for members and trainers at the same gym and a separate inbox for owner–trainer conversations. Each gym has independent history, unread counts and access deadlines.
- Added read-only grace, a fresh visible history on late rejoin, reconnection and duplicate-safe retries. Included [synthetic conversations and a walkthrough](docs/demo/README.md#private-chat-walkthrough). Competition scope is unchanged.

## 2026-12-18 · Chat planning

- Recorded the [IP-02 plan](docs/chat-implementation-plan.md) and the owner's decisions on two-way initiation, one conversation per member–trainer pair per gym and confirmed staff invitations.
- Clarified the 15-day read-only window. Timely renewal preserves history. Rejoining after the window starts a new gym membership and opens the same chat empty. The current application and release scope are unchanged.

## 2026-12-15 · Four dashboard views

- Replaced the fixed desktop split with a collapsible sidebar, an independently scrolling menu, saved desktop preference and reduced-motion support.
- Added member activity summaries, trainer job and application previews, and quick links that open personal log editors. Full profile details are available under Profile.
- Grouped owner actions, requests and plans by gym. Added counted review filters and compact submission rows for platform reviewers. Existing server permissions and decision steps remain in force.

## 2026-12-14 · Public guides and contact inbox

- Simplified the public header, kept Browse gyms in the hero and added a role preview, a membership walkthrough and three detailed guides.
- Added a shared contact form and an admin inbox with filtering, duplicate protection and resolution history. Only synthetic demo data is supported.

## 2026-12-14 · Landing page and dashboard navigation

- Added public entry points for members, trainers and gym owners. Reviewers use existing private sign-in.
- Added role-based navigation in a 30/70 desktop layout and a mobile drawer. Existing role tools keep their routes and the selected gym stays in the owner URL.

## 2026-12-13 · Demo login guidance

- Show sample sign-ins only when the API confirms demo provisioning. Explain how to open the demo from an external server.

## 2026-12-13 · Stage 5 local review

- Cleared private screens on sign-in and sign-out signals from other windows. Rechecked the current session before displaying new account data.
- Added keyboard navigation to dashboard content, page titles and focus for opened forms. Corrected a misplaced trainer icon on phones and improved field contrast in both themes.
- Tested the last gym grant across two live sessions. Recorded [findings, retests and limits](evidence/05-review/README.md).

## 2026-12-13 · Development port conflicts

- The combined launcher now selects available frontend and API ports when another server is running. The proxy and session origin follow the selected ports.

## 2026-12-13 · Stage 4 local testing

- Verified installation from the Stage 3 checkout, including a first-use MongoDB download. Exercised all six linked journeys and added session checks across the API.
- Rejected mismatched session headers on protected reads. Prevented delayed identity responses from restoring an older account after a tab switch.
- Cleared the owner workspace when branch access changed. An owner whose selected gym is unavailable can choose another authorized gym.

## 2026-12-13 · Stage 3, Part 10

- Connected J1–J6 in one browser rehearsal with a fresh member, owner and gym, an independent reviewer and an unrelated gym owner.
- Verified reimport, disposable restart, stale sessions and access to personal records at the membership expiry boundary.
- Extended strict TypeScript checks to the Playwright suite. Froze the [Stage 3 scope](docs/product/mvp-scope.md#stage-3-freeze) for release testing.

## 2026-12-13 · Stage 3, Part 9

- Added vacancy publication, optional verification requirements, trainer job search and application history.
- Added branch-specific applicant queues, shortlisting and final decisions. Kept credentials and health data out of applicant responses.
- Included two vacancies and two existing applicants in the disposable demo.

## 2026-12-13 · Stage 3, Part 8

- Added manual daily targets, a searchable 11-food catalogue with citations, serving previews and nutrition totals by India date.
- Added private weight history with an interactive chart and keyboard-accessible table. Members and trainers can use both screens without a gym.

## 2026-12-13 · Stage 3, Part 7

- Added a searchable exercise library, quick logging of reps, optional load and timed sets, and dated personal workout history.
- Members and trainers share their own saved workouts without needing gym access. Repeating a failed save with the same request key preserves a single record.

## 2026-12-13 · Stage 3, Part 6

- Added membership requests, owner decisions and full offline payment confirmation. Members and trainers can view access dates and history across multiple gyms.
- Included one free trial per person per gym, renewal after expiry, India-time calendar months, and protections against duplicate requests and payments.
- Seeded seven local examples. Added `npm run dev:demo` to select the disposable demo without editing private settings.

## 2026-12-13 · Stage 2.6 contract review

- Distinguished implemented routes from proposals, documented errors and recovery, and clarified verification and proposed membership transitions.
- Added API response tests and an [eight-stage status tracker](PLANS.md#eight-stage-status).

## 2026-12-13 · Development setup

- Separated shared role data from React component exports to address the Fast Refresh warning.
- Added private root `.env` support for MongoDB settings, with a credential-free example and isolated tests. The default demo remains local.
- Recorded the owner’s free-services-only requirement for the whole project.

## 2026-12-13 · Stage 3, Part 5

- Added a public gym directory with area, name and maximum plan price filters. Visitors can return from plan details with their search intact.
- Added optional saved-area searches and a shortcut to edit the preferred distance. Discovery uses approved revisions only.
- Corrected the demo guide to match Riverline Studio’s ₹1,300 roster price.

## 2026-12-13 · Stage 3, Part 4

- Imported four fictional gyms and their plans. Added gym registration, owner grants, draft editing and independent workspace selection.
- Added a private review queue, decisions with rejection feedback, resubmission and public approved listings. [Build](evidence/03-build/README.md) · [Checks](evidence/04-test/README.md)

## 2026-12-13 · Stage 3, Part 3

- Added a Train or Coach starting choice, editable personal preferences with conditional location fields and a professional profile with read-only verification. Member and trainer share one identity.
- Added the shared Zod contract, React Hook Form, four protected endpoints and profile-based trainer access. Seeded a home profile and four fictional trainer profiles. [Build](evidence/03-build/README.md) · [Tests](evidence/04-test/README.md)

## 2026-12-13 · Stage 3, Part 2

- Added synthetic registration, Argon2id password verification, MongoDB sessions, origin and CSRF checks, attempt limits, protected workspaces and logout.
- Enabled 15 local demo identities, isolated reviewer provisioning and repeatable login checks. Added live ownership checks and two test-only gym fixtures. [Build and screenshots](evidence/03-build/README.md) · [Results](evidence/04-test/README.md)

## 2026-12-13 · Stage 3, Part 1

- Built the React and Express workspaces, responsive light and dark start page, four role previews, live status and retry.
- Added a disposable MongoDB replica set, explicit external configuration, health checks and six API tests plus three Chrome tests. [Results](evidence/04-test/README.md)

## 2026-12-13 · Backend approval and build plan

- Recorded approval for the modular same-origin Express API, npm workspaces, Mongoose, Argon2id and MongoDB sessions.
- Documented collection relationships, API behavior for all six journeys and a ten-part implementation plan. Corrected the exercise library and progress references in the MVP scope.

## 2026-12-13 · Synthetic competition demo

- Recorded the owner's selection of synthetic accounts and gyms. Prepared a [demo roster](docs/demo/README.md) with 15 fictional identities, four gyms and linked membership and hiring examples. Account provisioning belongs to the future identity implementation.

## 2026-12-13 · Backend design proposal

- Drafted the Express layout, identity and tenant access model, MongoDB collections and initial folder structure. The [proposal](docs/backend-architecture.md) includes concurrent payment and request checks and is ready for owner review.

## 2026-12-12 · Frontend routing, forms and state

- Approved React Router, React Hook Form and Zod. Start with React state, Context and Fetch. Revisit TanStack Query when server data needs shared caching.

## 2026-12-12 · Frontend and target dates

- Recorded the owner's choice of React with Vite, TypeScript and Tailwind CSS in [ADR 0002](docs/decisions/0002-frontend.md). Routing, forms, state and architecture remain proposals.
- Updated the [working calendar](PLANS.md) for the 9–10 January 2027 submission target, with earlier delivery if ready. Spread 54 estimated build hours across 18 days and protected eight days for testing and release.
- No change to approved product scope. No dependency installation or application setup.

## 2026-12-12 · Planning baseline

- Recorded the approved competition priorities and the distinction between this release and the full product.
- Recorded MERN and the owner's choice of TypeScript. No supporting libraries or implementation plan approved yet.
- Consolidated discovery into 108 stable requirement IDs. Preserved the 15-day grace period, full offline payment rule and retained personal plan copies. Flagged scope ambiguities in the backlog.
- Created working instructions, product documents and an evidence pack. No application release.
