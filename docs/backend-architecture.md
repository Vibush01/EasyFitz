# EasyFitTrack backend architecture

**Architecture approved by the owner · 13 December 2026**

The approved architecture covers the [competition MVP](product/mvp-scope.md) and [six demo journeys](product/user-journeys.md). Review the detailed [API contract](api-contract.md) and [implementation plan](implementation-plan.md) before setup. The sample session limits, exact field names and product rules below are implementation proposals.

## Architecture and data flow

Use one modular Express API, one React app and one MongoDB database per environment. Serve the production React build and `/api/v1` on the same origin. In development, proxy `/api` from Vite to Express. A separate frontend and API deployment adds configuration for origins and cookies. Keep that option open if the chosen host requires it. Select a host after reviewing HTTPS, secrets, backups and operating cost.

```mermaid
flowchart LR
    Browser["React and Fetch"] -->|"Relative /api/v1 requests"| API["Express"]
    API --> Boundary["Session, request validation and access checks"]
    Boundary --> Modules["Identity, gyms, memberships, fitness and recruitment"]
    Modules --> Mongo[("MongoDB")]
    Boundary --> Sessions[("MongoDB session collection")]
```

Routes parse identifiers and allowlisted request fields with Zod. Feature services check the actor, scope and allowed state transition. Feature queries include the authorized `gymId` or personal `userId`. Return explicit response fields for the caller. Public search filters gyms and plans by publishable status and sends only approved fields. Private verification evidence goes through a reviewer-only route.

Register API routes and API errors before the SPA fallback. Reserve the fallback for browser navigation so a missing API endpoint returns a JSON 404. Expose a lightweight liveness endpoint and a readiness endpoint that reports whether MongoDB is reachable without returning environment details.

## Authentication and authorization

Use email and password with Argon2id and server-side sessions stored in MongoDB. The demo uses `express-session` and `connect-mongo`. Review account recovery and administrator MFA before admitting real users.

| Flow | Proposed design |
| --- | --- |
| Register | Normalize email and enforce uniqueness in MongoDB. Hash passwords using Argon2id. Start with a personal identity. Trainer profile setup and gym ownership are separate actions. |
| Log in | Verify credentials, use generic error messages and throttle attempts. Regenerate the session ID, then attach the authenticated account ID. Return a minimal signed-in user view through `GET /api/v1/auth/me`. |
| Store session | Send only an opaque session identifier in an HttpOnly, host-only cookie. Use Secure over production HTTPS and SameSite=Lax. Enforce idle and absolute expiry server-side. Start the design review with 30 minutes idle and 12 hours maximum for routine accounts. Set proxy trust only for the deployment's known proxy configuration. |
| Protect writes | Require a session-bound CSRF token and check the expected origin for state-changing requests, including establishing a login session. Issue a fresh token after session rotation. Use GET for reads. |
| Log out or revoke | Destroy the session and clear its cookie. Check current user status on protected requests. Invalidate outstanding sessions when an account is disabled, credentials change or platform privileges change. |
| Bootstrap admin | Use an explicit, restricted operator command to provision a separate platform reviewer identity. Audit the event. Use a distinct synthetic gym owner for the demo and refuse self-review on the server. No signup field assigns admin privileges. |

Base cookie and session behavior on the [Express session documentation](https://expressjs.com/en/resources/middleware/session/) and [OWASP session guidance](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html). Use [OWASP password storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) for the hash and benchmark its workload. Use the [OWASP CSRF guidance](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) to design and verify request protection.

Login establishes identity. On each protected request, load current permissions for the operation. A trainer dashboard switch never adds employer access. A gym owner needs an active grant for the specific gym. A reviewer can use the verification queue but cannot browse fitness logs. Membership dates control access to gym services and leave personal logs available. Use the [role matrix](product/user-roles.md) when adding routes.

The owner selected a [synthetic demo with multiple identities per role](demo/README.md). Provision the demo through a restricted setup operation. Exercise normal authentication and authorization on all demo routes. Review private write limits, secret storage and log redaction before deployment. Never log passwords, cookies, tokens, verification evidence or personal health fields. Resolve email verification, password recovery and administrator MFA before a future real-user launch.

## MongoDB access and data model

Use Mongoose for domain schemas, embedded records and indexes. Zod validates incoming requests, and feature services enforce business rules. Mongoose's `unique` schema option describes an index. Handle duplicate-key errors and test the installed indexes. [Mongoose validation](https://mongoosejs.com/docs/validation.html).

These collection names and indexes are proposals. Use a gym as the tenant, with an optional branch reference when branch features enter scope. Use one account ID across personal contexts. Store foreign keys as references and check scope in queries. Embed bounded data that is read and changed together. Keep growing histories in separate documents.

| Collections | Contents and scope | Initial index or invariant |
| --- | --- | --- |
| `users`, `trainerProfiles` | Private login fields and personal preferences in users. Professional profile in its own record. | Unique normalized email. Unique trainer profile per user. |
| `sessions`, `gymAccess` | Session records. Gym ownership and future staff grants separate from member entitlements. | Expiry index on sessions plus an explicit expiry check. Unique gym and user access record. |
| `gyms`, `gymVerifications` | Public listing fields and private drafts. Private review evidence and decision history belong to the gym. | Search verified listings by normalized area. Review queue by status and submission time. |
| `membershipPlans`, `memberships` | Plans scoped to a gym. One membership record follows the request from review through payment and activation, with a price and duration snapshot. | Gym and status for owner queues. User and creation time for history. Partial unique constraint on open or current records per gym and member, subject to the overlap policy below. |
| `vacancies`, `applications` | Vacancies scoped to a verified gym. Applications scoped to the applicant and the vacancy's gym. | Unique vacancy and applicant pair. Owner queue by gym and vacancy. |
| `exercises`, `workouts`, `weights` | Part 7 uses a small read-only exercise catalogue in the shared package. MongoDB stores personal dated workouts with bounded sets and exercise snapshots. Part 8 records personal weight measurements by instant. | User and date for logs and progress. |
| `foods`, `meals`, `nutritiontargets` | The API serves a read-only catalogue. Meals store the consumed quantity, unit, food, source and nutrient snapshot. One current manual target document per person. | User and date for summaries. Unique user for targets. Unique per-user retry keys for meals and weights when provided. |

### Relationships and ownership

```mermaid
erDiagram
    users ||--o| trainerProfiles : creates
    users ||--o{ sessions : authenticates
    users ||--o{ gymAccess : holds
    gyms ||--o{ gymAccess : grants
    gyms ||--o{ gymVerifications : submits
    gyms ||--o{ membershipPlans : offers
    membershipPlans ||--o{ memberships : defines
    users ||--o{ memberships : requests
    gyms ||--o{ vacancies : publishes
    vacancies ||--o{ applications : receives
    trainerProfiles ||--o{ applications : submits
    users ||--o{ workouts : logs
    exercises }o--o{ workouts : included_in
    users ||--o{ weights : records
    users ||--o| nutritiontargets : sets
    users ||--o{ meals : logs
    foods ||--o{ meals : supplies
```

| Record | Reference and validation rule |
| --- | --- |
| Identity | A personal user can have one trainer profile keyed by `userId`. Personal history always belongs to that user. Session user references apply after authentication. A separately provisioned reviewer receives platform review permissions. |
| Workspace | Create a gym and its initial owner grant together. Resolve access by active `(gymId, userId)`. Reject an ordinary profile edit that tries to supply staff, verification or administrator fields. |
| Review | Keep an immutable submitted snapshot for each `(gymId, revision)`. A pending review records its submitter and submission time. Add the reviewer's ID, decision, reason and server time once. Publish only the approved revision. |
| Membership | Read `planId` in the selected gym and derive `gymId` from that plan. Take `userId` from the session. Store the agreed plan revision, amount and duration even when the plan changes later. Each paid activation retains one embedded payment event. |
| Hiring | Use the signed-in trainer's profile and derive `gymId` from the vacancy. Index the pair of vacancy and trainer profile uniquely. Include only approved professional fields in the application view. |
| Fitness | Embed the exercise ID, name, units and sets in a workout. Each meal entry references a food and preserves the source, unit basis and calculated nutrients. Query weight, workouts and meals by authenticated user and time. |

Translate the [roster](demo/roster.json) aliases into database IDs during import. Check every reference before writing. In particular, owner2's grants for B and C must come from separate gym records. Trainer1's paid membership at B grants member access only.

### Writes that need particular care

- **Membership** — Calculate the agreed price and terms from the scoped plan on the server. Store money as an integer in minor units with currency. Use a conditional update for approval. Confirm the full offline amount and activate in one update on the same membership record, with payment method, actor and timestamps. A no-cost trial follows its own approval path and creates no payment. A retry cannot create a second payment event or change activation dates. Determine access using the current time and the exclusive end timestamp. Preserve expired records. [MongoDB atomic updates](https://www.mongodb.com/docs/manual/core/write-operations-atomicity/).
- **Duplicate requests** — Allow one open or current membership per person per gym in the MVP, with memberships at multiple gyms supported. Mark expired records closed as needed before inserting a new request, while access already stops at the end timestamp. Enforce the limit with a partial unique index on the gym and user pair for open statuses. Test concurrent requests and activation retries. Advance renewals and overlapping dates require a revised rule. [MongoDB partial indexes](https://www.mongodb.com/docs/manual/core/index-partial/).
- **Gym approval** — Publish the submitted revision and save the review decision together. Use a transaction if both gym and verification records change. Initialize a new gym and its owner grant together. Reject stale approvals. Keep review evidence out of the public response even after approval. [MongoDB transactions](https://www.mongodb.com/docs/manual/core/transactions/).
- **Recruitment** — Resolve eligibility from the current vacancy and trainer profile. The synthetic roster includes both verification states and both vacancy policies. Deny unverified applicants at gym A and allow them at B. Only the demo provisioner can set the synthetic verification flags. The application stores a professional snapshot, uses a unique vacancy and trainer pair and applies decisions only if the current status still matches. Acceptance leaves gym grants unchanged.
- **Distance and units** — Start directory filters with normalized locality or PIN code and a saved distance preference. Enable radius filtering only once gym coordinates and a search origin can be sourced reliably. Convert food units only with traceable, food-specific data. Retain the supplied unit and source.

Use separate local, test and production databases and credentials. Use a replica set for integration tests and release when a workflow uses multi-document transactions. Apply indexes through a repeatable setup step and verify they exist before accepting traffic. Keep versioned schema changes and seed scripts. Seed only synthetic users and traceable catalog data. Test database setup on a clean instance and rehearse backup and restore before storing real records. Session TTL cleans old records after expiry. Application access checks enforce expiry on time. [MongoDB TTL behavior](https://www.mongodb.com/docs/manual/core/index-ttl/).

## Project folders

Use npm workspaces to run the two apps independently with one root lockfile. Add a shared package only when a concrete public contract has both a frontend and backend caller. [npm workspaces](https://docs.npmjs.com/cli/using-npm/workspaces/).

```text
EasyFitz/
├── package.json                     # npm workspaces and root scripts
├── apps/
│   ├── web/
│   │   └── src/
│   │       ├── app/                 # Router, providers and app shell
│   │       ├── features/            # Onboarding, fitness, directory and dashboards
│   │       ├── components/          # Shared UI components
│   │       └── lib/                 # Shared browser Fetch wrapper
│   └── api/
│       ├── src/
│       │   ├── app.ts               # Build Express app for server and tests
│       │   ├── server.ts            # Validate config, connect and listen
│       │   ├── config/              # Environment schema
│       │   ├── db/                  # Connection and index setup
│       │   ├── middleware/          # Sessions, error handling and access helpers
│       │   └── modules/             # Identity, gyms, memberships, fitness, recruitment
│       └── tests/                   # API and database integration checks
├── tests/e2e/                       # Connected demo journeys
├── docs/
└── evidence/
```

Start with an API route, its input schema, service and model in the same feature folder. Extract a query helper when a second caller needs it. Keep the fitness module independent of gym operations. The gym module owns listing and verification. Membership and recruitment modules rely on its gym access checks.

## First checkpoints

1. **Foundation** — Once authorized, create the two workspaces, strict TypeScript checks, the API app/server split, environment validation and liveness/readiness checks. Verify a clean start, a helpful failure when required config is missing and correct JSON handling for API 404s.
2. **Identity and tenant isolation** — Test register, login, logout, session rotation, expiry, CSRF rejection, invalid input and revoked access. Use minimal synthetic records for two unrelated gyms to test a forbidden read and write. Check admin provisioning and deny self-review.
3. **First business slice** — Verify that the owner can prepare a private draft, an authorized reviewer can approve it and the directory shows only the approved fields. Add membership and recruitment after this path passes.

The [implementation plan](implementation-plan.md) stages identity, gym grants and full demo provisioning across the feature milestones. Keep early test fixtures isolated from the runnable demo.
