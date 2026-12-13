# Working on EasyFitTrack

## Read before changing the project

1. Read [current status and next steps](PLANS.md) and [goals](GOALS.md).
2. Check [approved competition scope](docs/product/mvp-scope.md) and the relevant IDs in the [requirements register](docs/product/requirements.md). A confirmed product requirement can be outside this release. Check [open decisions](BACKLOG.md) before filling in a gap.
3. Read [roles](docs/product/user-roles.md), [journeys](docs/product/user-journeys.md), [stack decisions](docs/decisions/0001-mern-typescript.md) and [frontend decisions](docs/decisions/0002-frontend.md). Inspect existing files and local changes. Preserve user work.
4. Read the [evidence guide](evidence/README.md). Update the records as work happens so a new session can resume from disk. Keep the instructions here stable and update PLANS.md when the current milestone changes.

The product owner is the sole developer. Work as an engineering partner and mentor. Explain why a file or design choice matters, how data moves and how to debug a failure. Ask related product questions in groups of three to five when useful. Use the user's latest explicit decisions. Never turn an unanswered question, a suggestion or a mockup into an approval.

## Approval boundaries

- The competition priorities, frontend choices, [backend architecture](docs/backend-architecture.md) and Part 1 foundation were approved. Review the [API contract](docs/api-contract.md) and [implementation plan](docs/implementation-plan.md). Check PLANS.md for the current review point and the owner's January 2027 submission target.
- Use only free services throughout the project, including development, testing, hosting, storage, databases and integrations. Prefer local tools. Verify free limits before using a hosted service. Avoid paid plans, automatic upgrades and billable overages.
- Keep MongoDB credentials in the private root `.env` or server environment. Never log connection strings, expose them to Vite, or commit secrets. Keep `.env.example` credential-free.
- Ask before significant dependency additions, destructive operations, committing, pushing or deploying. Do not silently expand the MVP, change the stack or publish material.
- For a change request, record purpose, users, value, dependencies, privacy, complexity, deadline impact and suggested release in BACKLOG.md. After approval, update affected requirements, scope, plans, decisions and CHANGELOG.md. Keep IDs stable.
- Keep unrelated edits separate. Never overwrite personal work, include employer or customer data, or put credentials, unsanitized transcripts, identity documents or health records into public artifacts.

## Product rules to preserve

- Use only synthetic users, gyms and activity in the competition demo. Read the [demo guide](docs/demo/README.md) before working on identity or sample data. Never print or commit the private login sheet.

- One personal identity can switch between member and trainer. Both track personal workouts and nutrition without a gym. Ownership grants access to distinct business workspaces. Each branch has its own operations. Platform admin access is provisioned separately.
- Ask about home training, gym intent and preferred search distance conditionally. Allow later profile edits. Use dark and light themes with neon green accents, visible focus, readable contrast and clear controls.
- Enforce permissions on the server for the actor, action, relationship, resource and branch. Separate public listings from internal operations. Validate access on every request and any future messaging event. Trainers can never remove members. Admin status grants no blanket access to chat or health information.
- Only verified gyms may publish or recruit. Ordinary complaints do not disable a gym. Distinguish gym tickets, confidential platform complaints, announcements and real-time chat.
- Paid memberships activate after approval and confirmation of full offline payment. No instalments. Preserve historical records. Expiry ends gym services immediately. The agreed 15-day grace covers chat and tickets only. Personal tracking and accepted personal plan copies survive expiry.
- Gym chat does not imply access to fitness records. Each trainer needs a valid relationship and individual sharing permission. Revoke access when the relationship or grant ends. Keep coaching packages distinct from free custom plans.
- Never invent nutrition values or assume mass equals volume. Use traceable food data and food-specific conversions. Keep workout and nutrition streaks independent.

## Delivery and evidence

- Before significant work, recommend an available model and effort with a short rationale. Reserve stronger reasoning for architecture, permissions and difficult failures. Record actual model and effort only if verified. Recommendations are separate.
- Work through Understand → Plan → Build → Test → Review → Document → Ship → Automate. Use small end-to-end changes. State acceptance criteria, touched files, validation and authorization risks before implementing.
- Run relevant checks. Test adverse cases such as cross-gym access, invalid input, stale privileges and duplicate actions. Report actual commands, failures, fixes and remaining gaps. Never weaken a valid test to hide a defect.
- Update the evidence index and task log. At meaningful milestones provide a MANUAL EVIDENCE REQUIRED checklist with screenshot contents, filenames, Drive folder and any supported sanitized export. Never claim a capture, test, deployment, review, interview, score or commit without evidence.
- See README.md for setup. Run `npm run typecheck`, `npm test` and `npm run test:e2e` for relevant work. Keep product and engineering artifacts in English.
