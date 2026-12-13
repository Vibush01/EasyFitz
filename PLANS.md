# Development plan

## Resume here

**13 December 2026 · Stage 2.6 reviewed, Stage 3 complete for the synthetic competition demo.** The [API contract](docs/api-contract.md) covers all 43 routes. The [test record](evidence/04-test/README.md) covers 49 API tests and 21 Chrome tests locally, including all six connected journeys. [Build scope is frozen](docs/product/mvp-scope.md#stage-3-freeze). See the [eight-stage status](#eight-stage-status).

**Free services only** — The owner confirmed this constraint for all development, testing, deployment and integrations on 13 December 2026. Prefer the free local demo. Verify any hosted option has no billable overages before use.

**Frontend decision** — The owner approved the [frontend stack](docs/decisions/0002-frontend.md), including React Router, React Hook Form, Zod and the initial React state, Context and Fetch approach.

**Release mode** — On 13 December the owner chose a synthetic competition demo with multiple accounts for each role and multiple gyms. The [demo roster and walkthrough](docs/demo/README.md) now support all 15 sign-ins. The disposable demo seeds all four gyms, plans and review states. The owner’s Atlas connection passed a read-only check on 13 December. External mode skips the demo import and the selected database had no collections at the time of the check. The local demo imports seven memberships, two vacancies and two applications.

**Backend approved on 13 December 2026** — Use a [same-origin modular Express API](docs/backend-architecture.md), npm workspaces, Mongoose and MongoDB-backed sessions with email and Argon2id password authentication.

**Next work** — Stage 4 release testing. Repeat the [linked flow](docs/foundation-walkthrough.md#check-part-10-in-a-browser) from a clean checkout, check access boundaries and log reproducible defects. Keep optional features in the backlog. Preserve the eight-day testing reserve. Request authorization before commits and pushes.

## Eight-stage status

The stages follow the [evidence lifecycle](evidence/README.md). Stages 2 and 3 use the original planning and build part numbers. Stage 1 follows the nine [requirements rounds](docs/product/requirements.md). Stages 4–8 group the remaining work by deliverable for tracking. Testing, documentation and source delivery happen throughout development.

### 1 · Understand — owner discovery complete

| Round | Subject | Status |
| --- | --- | --- |
| 1 | Identity, training and ownership | Recorded |
| 2 | Workspaces and verification | Recorded |
| 3 | Administration and complaints | Recorded |
| 4 | Workouts and progress | Recorded |
| 5 | Nutrition | Recorded |
| 6 | Discovery, payments and reputation | Recorded |
| 7 | Trainer profiles, recruitment and coaching | Recorded |
| 8 | Communication and plan access | Recorded |
| 9 | Operations, attendance and reporting | Recorded |

The [competition scope](docs/product/mvp-scope.md) is approved. All 108 requirements are recorded, including later work. Independent user validation is open under [Q10](BACKLOG.md).

### 2 · Plan — in progress

| Session | Deliverable | Status |
| --- | --- | --- |
| 2.1 | Language and supporting technology | Approved stack. Local tooling in use. |
| 2.2 | System boundaries, data flow, directory structure and deployment topology | Architecture approved. Local demo running. Atlas connectivity checked separately. |
| 2.3 | MongoDB ownership, relationships, embedding, indexes and discovery | Designed. Identity, profile, gym, membership, workout, nutrition, weight and recruitment storage implemented. Later collections pending. |
| 2.4 | Authentication, authorization and privacy | Architecture approved. Demo checks specified. Review real-user controls before a future public rollout. |
| 2.5 | Role navigation, themes and accessibility | Current screens tested on desktop and mobile. Full accessibility review pending. |
| 2.6 | API contracts, validation, error handling and transitions | 43 implemented routes including health probes. |
| 2.7 | Tests, release, recovery and CI | Local tests running. Release rehearsal, recovery and CI pending. |
| 2.8 | Acceptance criteria, estimates and dependencies | Ten-part estimate and six journeys documented. Revisit timing as work lands. |

### 3 · Build — all ten parts complete

| Part | Deliverable | Status |
| --- | --- | --- |
| 3.1 | Foundation, themes, health and database lifecycle | Complete |
| 3.2 | Authentication, sessions and role access | Complete for the synthetic demo |
| 3.3 | Profiles, onboarding and member/trainer switching | Complete |
| 3.4 | Gym workspaces, plans, verification and publication | Complete |
| 3.5 | Verified gym discovery, price filtering and saved preferences | Complete for area search |
| 3.6 | Memberships, offline payment and expiry | Complete for the disposable demo |
| 3.7 | Workout logging and history | Complete for personal quick logging |
| 3.8 | Nutrition, weight and progress | Complete for manual targets, basic foods and weight history |
| 3.9 | Recruitment and applications | Complete for verified gyms and trainer decisions |
| 3.10 | Integrate the six journeys and freeze scope | Complete for the local competition demo |

### 4–8 · Verification and delivery

| Stage | Part | Status |
| --- | --- | --- |
| 4 · Test | API and database checks | 49 passing locally |
| 4 | Browser checks | 21 passing locally |
| 4 | Linked six-journey regression and final access checks | Linked rehearsal passed locally. Release regression and final access review pending |
| 5 · Review | Code, privacy and interface checks during development | Ongoing |
| 5 | Independent review, accessibility, fixes and retesting | Pending |
| 6 · Document | Setup, file walkthrough, API and demo guide | Current for Parts 1–10 |
| 6 | Final user guide, known limitations and clean setup verification | Pending |
| 7 · Ship | GitHub source checkpoints | Stage 3 [source history](https://github.com/Vibush01/EasyFitz/commits/main/) and [checkpoint record](evidence/07-ship/README.md) |
| 7 | Runnable release verification, demo rehearsal and submission | Pending |
| 8 · Automate | Repeatable local build, tests and disposable demo setup | Available |
| 8 | CI, failure handling and recorded automation run | Pending |

## Working calendar · 12 December 2026 to 10 January 2027

The owner aims to submit on **9–10 January 2027**, earlier if ready. The official cutoff remains unverified. This proposed calendar uses India time and 12 December as day 1. It aims for readiness on 9 January and keeps 10 January as a fallback. Publication and submission require owner authorization.

| Dates, inclusive | Objective |
| --- | --- |
| 12–14 December | Discovery and planning. Finish architecture and obtain approval before development. |
| 15 December–1 January | 18 development days. Build and test incrementally. Freeze feature work on 1 January. |
| 2–9 January | Eight days reserved for testing, fixes, documentation and release verification. |
| 10 January | Contingency for submission if still needed and permitted. |

### Development allocation

The original estimates below are retained for comparison. The local build finished early on 13 December. The day numbers count from 12 December. Each date has a three-hour baseline. If two parts share a date, finish one and use the remaining time for the next. For example, 16 December has two hours for the foundation and one for authentication.

| Part | Days | Hours | Dates | Checkpoint |
| --- | --- | ---: | --- | --- |
| 1 | 4–5 | 5 | 15–16 Dec | Buildable foundation, responsive shell and both themes |
| 2 | 5–7 | 6 | 16–18 Dec | Authentication, restricted admin entry and denied cross-gym access |
| 3 | 7–9 | 5 | 18–20 Dec | Editable onboarding and member/trainer switching |
| 4 | 9–11 | 6 | 20–22 Dec | Private gym draft, plans, protected verification and approval |
| 5 | 11–12 | 5 | 22–23 Dec | Search and inspect only verified public listings |
| 6 | 13–14 | 6 | 24–25 Dec | Request, approval, recorded payment, activation and expiry |
| 7 | 15–16 | 6 | 26–27 Dec | Exercise selection, set logging and history without membership |
| 8 | 17–18 | 5 | 28–29 Dec | Manual targets, food summary, weight and progress view |
| 9 | 18–20 | 5 | 29–31 Dec | Vacancy, application, owner decision and status |
| 10 | 20–21 | 5 | 31 Dec–1 Jan | Rehearse all six journeys, fix integration failures and freeze scope |
| | Total | 54 | 18 days | Preliminary estimate, subject to review |

At 3–4 hours daily, 18 days provide 54–72 hours. The estimate uses every baseline hour, including holidays. Any fourth hours are contingency. If approval takes longer or a day is missed, recalculate remaining work and review scope with the owner before taking time from testing or changing commitments.

### Testing and release reserve

On 2–3 January, run all six journeys and regression checks. On 4 January, test authorization, privacy and tenant isolation. Use 5–6 January for fixes, accessibility and UX. On 7 January, verify a runnable release or authorized deployment. On 8 January, rehearse the demo and check submission evidence. On 9 January, repeat critical checks and prepare the final submission. Earlier delivery is possible if checks finish early and the owner approves.

## Definition of done for a part

- Agree linked requirements, files, roles, failure cases, dependencies and test plan.
- Implement the smallest complete database, API and interface path that satisfies the approved criteria.
- Run unit, integration and relevant journey checks including adverse input and tenant boundaries. Review for regressions and privacy. Record unresolved issues.
- Update setup instructions, backlog, change history and evidence. Ask before a Git checkpoint. Carry unresolved work forward explicitly.
