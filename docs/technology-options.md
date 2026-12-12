# Stage 2.1 · Technology decisions and proposals

## Approved on 12 December 2026

| Area | Decision | Record |
| --- | --- | --- |
| Stack and language | MongoDB, Express, React and Node.js with TypeScript on both sides | [ADR 0001](decisions/0001-mern-typescript.md) |
| Browser application | React with Vite and TypeScript | [ADR 0002](decisions/0002-frontend.md) |
| Styling | Tailwind CSS for the responsive light and dark themes | [ADR 0002](decisions/0002-frontend.md) |
| Routing | React Router | [ADR 0002](decisions/0002-frontend.md) |
| Forms and validation | React Hook Form and Zod | [ADR 0002](decisions/0002-frontend.md) |
| Initial state and API requests | Local React state, Context and Fetch. Revisit TanStack Query as needed. | [ADR 0002](decisions/0002-frontend.md) |

No packages, accounts, services or deployment have been set up. Verify versions, compatibility, provider terms and costs before adoption.

## Architecture proposals

| Choice | Recommendation for discussion | Alternative and trade-off |
| --- | --- | --- |
| API organization | One modular Express application with feature areas for identity, fitness, gym operations and recruitment. A single repository could contain the web and API projects. | Separate services would add operational work and distributed authorization to a short solo project. Server layout is still open. |
| Repository layout | Review `apps/web` and `apps/api` in one repository. Add a shared workspace if a concrete validation contract has both a browser and server caller. | Keeping the apps together lets a single change update both sides of a feature. A shared workspace needs an explicit public boundary so private records stay on the server. |
| Language settings | Strict TypeScript with an explicit type-check step. Share only deliberately public contracts. | Looser settings simplify rapid drafts but leave more undefined cases for runtime tests. |

## Supporting choices to investigate next

| Concern | Starting proposal | Decision or cost to check |
| --- | --- | --- |
| Authentication | Compare server-side sessions using protected cookies with a managed identity service. Prefer a same-origin browser setup if feasible. | Hosting arrangement, session revocation, password recovery, CSRF protections, account cost and admin provisioning. |
| Authorization | Central server policy checks plus resource-scoped queries per action. | Simple role checks alone do not express branch access, employment, membership expiry and consent. |
| Data and location | Evaluate Mongoose against the MongoDB driver. Start with area filters. Consider GeoJSON and geospatial indexes for distance search. | ODM convenience versus explicit queries, index design, geocoding cost and location consent. |
| API and logs | Consider REST with OpenAPI and structured logs with explicit redaction. | Keep contracts close to validation and keep tokens, private bodies and documents out of logs. |
| Testing and CI | Evaluate Vitest, API integration tests with Supertest, isolated MongoDB fixtures and Playwright for six journeys. Add a type-check, test and build workflow once real commands exist. | Balance realistic database tests and browser coverage against fixture maintenance and CI time. |
| Files and messaging | Evaluate private object storage if verification requires uploads. Consider Socket.IO only if chat enters scope. | Access controls, file validation, retention, moderation, per-event permission checks and operating costs. |
| Notifications | Begin with in-app and opted-in email reminders if scheduled work enters scope. | Prevent duplicate sends, choose provider and approve costs before enabling external delivery. |
| Deployment | Compare a single origin serving the React build with Express against separate frontend and API hosting. Evaluate managed MongoDB separately. | Review maintenance, TLS, access controls, backups, monitoring, regions, cost, rollback and release approval. |

## Example data flow to review

For a membership request the React form submits a selected gym and plan. Express identifies the user, validates the request and looks up the plan within that gym. The server stores a pending request with the agreed price and returns only the applicant's view. An authorized owner later reviews the request and separately confirms full offline payment. The UI refreshes from the server response. Test multiple submissions, changed prices and access from another gym before calling this workflow complete.
