# IP-01 · Landing page and dashboard navigation

**14 December 2026 · Implementation plan · Parts 1.1–1.3 implemented locally**

The [implementation and test record](../evidence/development-log.md#eft-040--landing-page-and-shared-navigation) covers Parts 1.1–1.3.

Baseline [local checkpoint](../evidence/07-ship/README.md#eft-038--local-review-checkpoint) `f8653ea` · [Change request](../BACKLOG.md#cr-001--landing-page-and-dashboard-navigation) · [Resume here](../PLANS.md)

A visitor should be able to choose a starting point in one screen. A signed-in user should be able to open any current tool without going back to the homepage. A member should be able to log a workout even if they have never joined a gym.

## Decisions and boundaries

| Confirmed direction | Proposed implementation |
| --- | --- |
| Explain benefits for members, trainers and gym owners. Keep administration off the landing page. | Replace the four public workspace cards with a three-audience landing page. Keep generic sign-in and the existing protected reviewer route. |
| Keep the current neon green, black and light themes. | Retain the logo, Anton headings, Manrope body text, existing color variables and saved theme preference. Use the supplied references for hierarchy, spacing and grouping. |
| Give the main screen at least 70% and the sidebar 30%. | Use a full-width 30/70 desktop layout. Below 1024 CSS pixels, put navigation in a drawer so the open page gets the full width. |
| Work one change at a time. Discuss missing features in the next plan. | Use eight independently reviewable parts. Each part ends with a working route, a test and a review checkpoint. Parts 1.1–1.3 are implemented. Parts 1.4–1.8 are pending. |

This plan covers presentation, navigation and reuse of existing tools. It requires no new API routes, permissions, database collections, paid services or libraries. The [competition baseline](product/mvp-scope.md#stage-3-freeze) stays intact until a release decision. Related requirements include REQ-001–009, 012–016, 020–023, 028–032, 036, 039–043, 050–053, 056–059, 067 and 085 in the [register](product/requirements.md).

## 1. Public landing page

### Page order and draft copy

| Section | What the visitor sees and can do |
| --- | --- |
| Header | EasyFitTrack logo, **How it works**, **Who it's for**, **Find gyms**, theme control, **Sign in** and **Get started**. Collapse secondary links into a menu on narrow screens. Retain the server mode indicator. |
| Hero | **Your fitness. Your way.** Train at home, find a gym, or grow your coaching career. Run a gym? Manage memberships and hiring in one place. Use the existing sprint photo with a readable overlay. **Get started** scrolls to the three role choices. **Find gyms** opens the public directory. |
| Role choices | Show the three benefits and actions below. Lay the cards side by side on wide screens and stack them in the same order on phones. Provide one primary action and a quieter sign-in link per role. |
| How it works | Choose a starting role → complete a personal profile or gym draft → open the relevant tools. Show where gym verification fits. Make clear that personal tracking works immediately without a membership. |
| Product preview | Show one clean, synthetic example at a time. Suggested examples are a workout log, a trainer application and a gym membership request. Use local assets and accessible captions. Use short illustrative examples with fictional values for the initial landing page. |
| Common questions | Explain home training, using member and trainer views on one account, gym verification, full offline payment and what happens to personal history after membership expiry. Use expandable native disclosure controls. |
| Closing action and footer | Repeat **Choose your role** and **Sign in**. Include the directory, section links, theme access, service status, demo reset guidance where relevant and copyright. Include only working destinations. |

### Role cards and existing routes

| Audience | Benefit copy | Primary signup | Returning user |
| --- | --- | --- | --- |
| Member | **Train wherever you are.** Log sets, meals and weight. Compare verified gyms when you're ready. | Start training → `/register?start=member` | `/workspaces/member` |
| Trainer | **Find your next coaching role.** Create a trainer profile, apply to gyms and track your own training with the same login. | Start coaching → `/register?start=trainer` | `/workspaces/trainer` |
| Gym owner | **Run each gym from one account.** Prepare plans, submit for verification, handle membership requests and hire trainers. | Register a gym → `/register?start=owner` | `/workspaces/owner` |

- General sign-in goes to `/login`. Keep `/gyms`, `/gyms/:id` and the existing return to a selected gym after sign-in. Preserve directory filters on return.
- For a signed-in person, replace signup prompts with **Open dashboard** for available views. If eligible, offer **Create trainer profile** via `/account/member?setup=trainer` or **Register a gym** via `/account/member?setup=gym`. A role choice starts onboarding and grants no privileges.
- Keep the landing page free of Admin links, cards, sample reviewer accounts and signup options, including in the mobile menu and footer. Provisioned reviewers can sign in at `/login` or use the existing direct `/workspaces/admin` demo entry. When signed in, they get the neutral **Account** link and no personal setup actions. Keep server authorization on `/account/admin`.
- Use a descriptive page title, one H1, logical headings and a clear focus target for each section link. Avoid invented testimonials, statistics, pricing or promises about future features. No personal data from the supplied screenshots enters the site.

## 2. Shared dashboard layout

### Desktop wireframe

```text
┌─────────────────────────┬───────────────────────────────────────────────────────────┐
│ EasyFitTrack            │ Member / Dashboard                   Demo    Theme       │
│                         ├───────────────────────────────────────────────────────────┤
│ Account name            │ Welcome back, [first name]          [Open workouts]       │
│ Member ▾                │                                                           │
│                         │ ┌─────────────────────────┐ ┌───────────────────────────┐ │
│ ● Dashboard             │ │ Latest workout          │ │ Nutrition today           │ │
│                         │ │ Last log or first step  │ │ Daily summary or setup    │ │
│ MY FITNESS              │ └─────────────────────────┘ └───────────────────────────┘ │
│   My workouts           │                                                           │
│   My nutrition          │ Quick actions                                             │
│   Weight history        │ [My workouts]  [My nutrition]  [Weight history]           │
│                         │                                                           │
│ GYMS                    │ My memberships                                            │
│   My memberships        │ Gym • plan • current status • end date, when available   │
│   Find gyms             │                                                           │
│                         │                                                           │
│ Profile                 │                                                           │
│ Sign out                │                                                           │
└─────────────────────────┴───────────────────────────────────────────────────────────┘
       30% sidebar                               70% feature area
```

Use a dedicated dashboard container outside the public page width limits. The current global `.shell` caps width at 1240px and `.account-page.dashboard` caps it again at 1120px. Leaving those limits in place would waste space on large displays.

- Use two grid tracks, `minmax(0, 3fr) minmax(0, 7fr)`, without an external column gap. Put padding and the divider inside the tracks. At 1280px the layout is 384px + 896px. At 1440px it is 432px + 1008px. Measure the outer panels against the usable viewport width. Limit individual text lines and forms for readability.
- Make the sidebar sticky, viewport height and independently scrollable when needed. Keep brand and workspace context first, related links in labeled groups, account actions and sign-out last. Keep the selected link in place. Use an icon, text, active marker and `aria-current="page"`. Avoid a second copy of the same navigation across the top.
- The main header contains the section title, relevant context, mode indicator, theme toggle and one primary action. The active gym remains visible on every business screen. Use compact status cards, a first row of priority actions, then lists or forms. Keep tables readable with wrapping or stacked rows at small widths.
- Keep dark page `#0a0b0c`, card `#151618`, lime `#b0ff39`, light page `#f6f7f4`, white cards and light-theme accent `#397000` through the existing theme variables. Use a tinted surface for active links, words for status and the existing visible focus and field borders. Keep transitions brief and respect reduced motion.

### Tablet and phone

Below the proposed 1024px breakpoint, show a compact header with Menu, the current section and theme control. Keep the active gym visible above owner actions. Let the main pane occupy 100% when the menu is closed. Stack cards when they would squeeze text or controls. Avoid pushing the full navigation list above the task.

Use the same navigation model in a modal drawer, up to 360px or 88% of the viewport. Move focus inside on open, contain Tab, prevent background scrolling and provide a labeled close button. Escape and backdrop dismissal restore focus to Menu. Selecting a destination closes the drawer and focuses the new heading. Close the drawer on resize to desktop, logout or identity change. Keep keyboard skip navigation and aim for 44px touch targets.

## 3. Role-specific navigation and screen priorities

Keep a single source for labels, paths, active states and titles. Every sidebar item opens a working screen. Sub-actions such as recording payment belong with their selected record. A link to a tool uses the tool's name. A button labeled **Log workout** must actually open the editor.

| Workspace | Sidebar groups in order | Default screen and actions |
| --- | --- | --- |
| Member | Dashboard · **My fitness** → My workouts, My nutrition, Weight history · **Gyms** → My memberships, Find gyms · **Account** → Fitness profile, eligible setup actions | A first-time user sees the current goals form. A returning user sees the latest workout, today's nutrition, membership status and shortcuts. A home user can skip gym discovery. |
| Trainer | Dashboard · **Coaching** → Trainer jobs, My applications · **My fitness** → My workouts, My nutrition, Weight history · **Gyms** → My memberships, Find gyms · **Account** → Trainer profile | Prioritize professional profile status, open roles and existing application decisions. Use the reference's filter and row pattern for jobs. Keep personal tracking separate from professional activity. |
| Gym owner | Active gym selector · **Business** → Gym details and plans, Memberships, Hiring, Register gym · **Account** → available personal views | Gym details serve as the overview. Lead with verification status and the next allowed action. Show plans, membership requests and hiring entry points for the selected gym. Keep draft editing, verification feedback and full payment confirmation in their existing flows. |
| Admin · private | **Gym verification** → Review queue with Pending, Approved and Rejected filters · **Account** → Sign out | Open the pending queue. Use compact rows with gym name, revision and submission time. Open details for evidence, approval or rejection with reason. Keep the confirmation step and limit displayed fields to the current reviewer contract. |

**Shared account controls.** Offer Member ↔ Trainer switching only when the session has both views. Offer **Create trainer profile** when appropriate. Open owned gyms through a separate business workspace. The owner can return to a personal view without mixing business records into it. Keep reviewer identities separate. Keep Home, theme and sign-out reachable at every size.

### URL and data rules

| Destination | Plan |
| --- | --- |
| Personal dashboard | Keep `/account/member` and `/account/trainer`. Preserve first-time setup, `?setup=preferences`, `?setup=trainer` and `?setup=gym`. Propose `?tab=profile` for the existing full profile editor and details. Preserve links to edit or finish setup from the dashboard. |
| Personal tools | Preserve `?tab=workouts`, `?tab=nutrition`, `?tab=progress`, `?tab=memberships` and `/gyms`. Fetch only the current person's data. Keep membership history separate from gym services that expire. |
| Trainer tools | Preserve `/account/trainer?tab=jobs`. Propose `?tab=jobs&list=applications` to link to the existing My applications filter. Keep both filters, search and status labels in the jobs screen. |
| Owner | Preserve `/account/owner?gym=<id>` plus `&tab=memberships` or `&tab=hiring`. Keep `/account/owner?setup=gym` for additional gyms. Preserve the current tab on an authorized branch change. On first entry, use the existing first authorized gym and show its name. An invalid or revoked selection prompts a new choice without silently switching branches. Unpublished gyms see verification guidance in Hiring. |
| Reviewer | Preserve `/account/admin` and the existing review status filter. No new platform actions. |

Use React Router for navigation, refresh and Back/Forward. Keep valid setup links ahead of generic defaults. Resolve an unknown tab to the authorized home for that view. Reject inaccessible workspaces through the existing session check. Preserve a single public gym directory and a clear route back to the signed-in workspace.

For the personal overview, reuse scoped reads such as `me/workouts?limit=1`, `me/nutrition?date=YYYY-MM-DD` using the existing India date helper, and `me/memberships`. Use the trainer's existing profile and applications, and the owner's existing authorized gym list and detail data. Show exact totals only when complete data is available. Avoid fetching every history page for summary cards. Keep create, approve, pay and save actions in their existing components.

- **Loading or failure** — Show a stable placeholder, an accessible message and a retry for the affected section. Keep other authorized tools usable. A failed request must never look like zero activity.
- **No data** — Offer the next useful step, such as opening workouts or completing a profile. Suppress irrelevant gym prompts for home-only users. Never fill the layout with fictitious progress or counts.
- **Access changes** — Keep the existing identity watcher, cross-window invalidation, stale-response cancellation and server checks. Clear private views before replacing accounts. Cancel stale gym queries and discard local drafts when the account, grant or branch changes. Never replay a write against the new selection.

## 4. What the reference screens contribute

| Reference | Apply in IP-01 | Discuss in the next feature plan |
| --- | --- | --- |
| Member | Clear welcome, prominent action and grouped activity summaries | Workout and nutrition streaks, schedules, records, templates, plan requests and bookings |
| Trainer roster | Compact header, filters, readable rows and a clear action per record | Gym and personal clients, sharing consent, adherence and assigned plans |
| Gym | Visible branch, urgent work first, compact empty states | Announcements, expiry reminders, attendance, peak hours and growth analytics |
| Admin | Structured queue with row details, responsive columns and explicit decisions | Platform support, user oversight, event analytics and moderation policy |

Chat and tickets also belong in the next discussion. These ideas have no active menu entries or homepage promises in this plan. The screenshots provide layout references only. Keep all names, photos, contacts, activity logs and example numbers from them out of the repository and demo.

## 5. Implementation order

Each part builds on the previous checkpoint. Finish the named check and review the result before moving on. Keep unscheduled features in the [backlog](../BACKLOG.md).

| Part | Estimate | Deliverable and review checkpoint |
| --- | --- | --- |
| 1 · Landing page | 3–4 h | Replace Home, keep account routing and update public navigation tests together. Check all three signup paths, generic login, directory and private reviewer entry. Review desktop and phone before dashboard changes. |
| 2 · Desktop sidebar | 3–4 h | Extract the shared layout and navigation model. Mount existing role panels unchanged. Confirm 30/70 sizing and correct active links. Retain current narrow-screen navigation until Part 3. |
| 3 · Mobile navigation | 2–3 h | Add the accessible drawer and responsive header. Test open, close, selection, resizing and keyboard focus. |
| 4 · Member dashboard | 2–3 h | Arrange existing personal summaries and actions. Test first signup, home-only use, missing data, active and expired memberships, and profile editing. |
| 5 · Trainer dashboard | 1–2 h | Group jobs, applications and personal tracking. Test switching both ways with the same history and checking eligibility. |
| 6 · Gym owner dashboard | 2–3 h | Move owner navigation into the sidebar, preserve gym selection and reskin details, membership and hiring panels. Test two gyms, draft and approved states, and revoked access. |
| 7 · Private admin dashboard | 1–2 h | Apply the shared layout and responsive queue. Test approve, reject, conflicting decisions, denied access and absence from the public page. |
| 8 · Integration and evidence | 2–3 h | Complete the matrix below, resolve regressions, sanitize screenshots and update the status, route guide and evidence. |

**Planning estimate** — 16–24 hours, roughly 4–8 working days at 3–4 hours per day. Re-estimate after Part 3. Protect the eight-day test reserve and the 9–10 January 2027 submission target. If time tightens, keep the verified baseline runnable and defer extra polish or summary cards before reducing access and journey coverage.

### File responsibilities

Paths below are relative to [apps/web/src](../apps/web/src). Proposed new files are named for planning purposes.

| Location | Responsibility |
| --- | --- |
| [main.tsx](../apps/web/src/main.tsx), [styles.css](../apps/web/src/styles.css), [app/Connection.tsx](../apps/web/src/app/Connection.tsx) | Route between public and dashboard layouts. Keep one theme owner, one connection monitor and one main landmark. Scope width rules by layout. |
| New `features/landing/LandingPage.tsx` and `landing.css` | Public copy, section links, role cards and FAQ. Use an explicit three-role allowlist. |
| [features/auth/Account.tsx](../apps/web/src/features/auth/Account.tsx), [roles.ts](../apps/web/src/features/auth/roles.ts), [client.ts](../apps/web/src/features/auth/client.ts) | Preserve sign-in, authorized views, redirects and session refresh. Keep the complete role registry for authenticated routes. |
| New `features/dashboard/DashboardLayout.tsx`, `Sidebar.tsx`, `navigation.ts`, `dashboard.css` | Shared desktop and mobile navigation. Resolve a role and query to the same label, active link, page title and content. Move layout styles out of [profiles.css](../apps/web/src/features/profiles/profiles.css). |
| New `features/dashboard/PersonalOverview.tsx` and [existing feature modules](../apps/web/src/features) | Reuse personal tracking and profile views. Coordinate the jobs filter with the URL. Share the selected gym between sidebar and [OwnerPanel](../apps/web/src/features/gyms/Business.tsx) without duplicating requests. Keep the existing AdminPanel review logic. |
| [Browser tests](../tests/e2e) | Update old navigation assumptions in the same part as each UI change. Add focused landing, navigation and layout tests. Keep existing business and permission assertions. |

## 6. Acceptance and handoff

- **Public entry** — Exactly three audience cards. Check signed-out, member, trainer, owner and reviewer sessions. No public admin promotion or registration. Test Demo and External modes, all 15 demo sign-ins and private reviewer access. Update [foundation](../tests/e2e/foundation.spec.ts) and [identity](../tests/e2e/identity.spec.ts) tests that currently locate Admin on the homepage. Exercise reviewer sign-in directly and keep the unauthorized-route assertions.
- **Navigation** — Run every sidebar link, bookmark, reload and browser history path. Check setup links, switching, session expiry, cross-tab sign-out, denied direct URLs, stale responses and gym revocation. Update [keyboard checks](../tests/e2e/review.spec.ts) and re-run [access tests](../tests/e2e/access.spec.ts). Use a shared test helper for opening mobile navigation where required.
- **Visual review** — Test 320, 375, 768, 1023, 1024, 1280 and 1440px in both themes. Verify desktop pane proportions, large text, 200% zoom, reduced motion, visible focus, labeled controls, keyboard order, long names and empty, error and loading states. No page-level horizontal scrolling, clipped actions or hidden sign-out.
- **Regression** — At each part run TypeScript and relevant Playwright specs. At integration run `npm run typecheck`, `npm test` and `npm run test:e2e`, including [J1–J6](product/user-journeys.md). The previous 54 API and 28 browser checks are historical results. Record fresh results after implementation.
- **Continuity** — After each part, record its status, changed files, tests, findings and exact next step in [PLANS.md](../PLANS.md) and the [evidence log](../evidence/development-log.md). Record the last working revision and any pending changes. Keep each part independently reversible. Preserve the last working layout if a part fails. Git checkpoints and publication require owner direction.

**Resume point** — Part 4. Build the member overview using the existing profile, workouts, nutrition and memberships inside the shared layout. Plan the missing product features separately in IP-02.
