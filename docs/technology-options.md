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

Part 1 dependencies and setup are recorded in the [root workspace](../package.json) and [setup guide](../README.md). Part 2 uses Node’s built-in Argon2id, express-session and connect-mongo. Part 3 uses React Hook Form and a shared Zod workspace for profile input.

## Backend approved on 13 December 2026

Use one modular Express API on the same origin as the React app. Organize `apps/web` and `apps/api` as npm workspaces. Use Mongoose, email and password authentication with Argon2id, and server-side sessions stored in MongoDB. Apply resource-scoped access checks inside Express. See the [architecture](backend-architecture.md) and [proposed implementation details](implementation-plan.md).

## Supporting choices to investigate next

| Concern | Starting proposal | Decision or cost to check |
| --- | --- | --- |
| Identity | Local session and reviewer checks passed. | Review HTTPS, shared rate limits, recovery and MFA before real users. |
| Location | Start with area filters. Consider GeoJSON and geospatial indexes for distance search. | Coordinate provenance, geocoding cost and consent. |
| API and logs | Consider REST with OpenAPI and structured logs with explicit redaction. | Keep contracts close to validation and keep tokens, private bodies and documents out of logs. |
| Testing and CI | Evaluate Vitest, API integration tests with Supertest, isolated MongoDB fixtures and Playwright for six journeys. Add a type-check, test and build workflow once real commands exist. | Balance realistic database tests and browser coverage against fixture maintenance and CI time. |
| Files and messaging | Evaluate private object storage if verification requires uploads. Consider Socket.IO only if chat enters scope. | Access controls, file validation, retention, moderation, per-event permission checks and operating costs. |
| Notifications | Begin with in-app and opted-in email reminders if scheduled work enters scope. | Prevent duplicate sends and verify that delivery stays free without billable overages. |
| Deployment | Start with a local same-origin release. Evaluate only free hosting and free managed MongoDB if needed. | Review TLS, access, backups, monitoring, region, cost, rollback and release approval. |

## Example data flow to review

For a membership request the React form submits a selected gym and plan. Express identifies the user, validates the request and looks up the plan within that gym. The server stores a pending request with the agreed price and returns only the applicant's view. An authorized owner later reviews the request and separately confirms full offline payment. The UI refreshes from the server response. Test multiple submissions, changed prices and access from another gym before calling this workflow complete.
