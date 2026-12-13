# Development plan

## Resume here

**Stage 3 · Part 4 complete on 13 December 2026.** Gym drafts, plan creation, tenant access and review decisions passed [22 API tests and ten browser checks](evidence/04-test/README.md) including earlier regressions. Review the [local demo](README.md) before Part 5. External product validation remains open.

**Frontend decision** — The owner approved the [frontend stack](docs/decisions/0002-frontend.md), including React Router, React Hook Form, Zod and the initial React state, Context and Fetch approach.

**Release mode** — On 13 December the owner chose a synthetic competition demo with multiple accounts for each role and multiple gyms. The [demo roster and walkthrough](docs/demo/README.md) now support all 15 sign-ins. All four gyms, plans and review states are seeded. Membership and hiring records follow in their respective modules.

**Backend approved on 13 December 2026** — Use a [same-origin modular Express API](docs/backend-architecture.md), npm workspaces, Mongoose and MongoDB-backed sessions with email and Argon2id password authentication.

**Next decision** — Review Part 4 before starting discovery. Resolve Q4 on area search, pricing filters and the role of saved distance preferences. The remaining parts have 32 estimated development hours. Preserve the eight-day testing reserve. Request authorization before commits and pushes.

## Planning sessions

| Session | Deliverable | Status |
| --- | --- | --- |
| 2.1 | Language and supporting technology | Frontend and backend stack approved. Test and runtime tools proposed. |
| 2.2 | System boundaries, data flow, directory structure and deployment topology | Approved. Provider selection deferred for local demo. |
| 2.3 | MongoDB ownership, relationships, embedding, indexes and discovery | Relationship diagram and implementation rules drafted |
| 2.4 | Authentication, authorization and privacy | Architecture approved. Demo checks specified. Review real-user controls before a future public rollout. |
| 2.5 | Role navigation, themes and accessibility | Screen behavior proposed for incremental design review |
| 2.6 | API contracts, validation, error handling and transitions | Six-journey contract drafted |
| 2.7 | Tests, release, recovery and CI | Local demo and checks proposed |
| 2.8 | Acceptance criteria, estimates and dependencies | Owner requested Stage 3 Parts 1–4 on 13 December. Later parts remain incremental. |

## Working calendar · 12 December 2026 to 10 January 2027

The owner aims to submit on **9–10 January 2027**, earlier if ready. The official cutoff remains unverified. This proposed calendar uses India time and 12 December as day 1. It aims for readiness on 9 January and keeps 10 January as a fallback. Publication and submission require owner authorization.

| Dates, inclusive | Objective |
| --- | --- |
| 12–14 December | Discovery and planning. Finish architecture and obtain approval before development. |
| 15 December–1 January | 18 development days. Build and test incrementally. Freeze feature work on 1 January. |
| 2–9 January | Eight days reserved for testing, fixes, documentation and release verification. |
| 10 January | Contingency for submission if still needed and permitted. |

### Development allocation

The day numbers below count from 12 December. Each date has a three-hour baseline. If two parts share a date, finish one and use the remaining time for the next. For example, 16 December has two hours for the foundation and one for authentication.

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
