# Development log

## EFT-001–009 · Understand and prioritize

- **Source and objective** — Owner's EasyFitTrack master brief and product discovery conversation. [Prompt excerpts and round-level decisions](01-understand/discovery.md). Understand the full product and agree a competition scope before implementation.
- **Context** — Codex in the owner's IDE. Consolidated 12 December 2026, IST. Original per-round times and actual model settings unknown. See [model rationale](model-usage.md) and [capabilities](capabilities-used.md).
- **Approach** — Inspect the workspace read-only, interview the owner by domain, compare alternatives, record constraints and prioritize six connected journeys. The owner selected separate gym workspaces, full offline payments, a 15-day communications window and retained personal copies.
- **Observed** — Ran `pwd`, `ls -la`, `git status --short --branch`, `wc -lc` and `cat` on the supplied brief where applicable. The project directory was empty. Git reported that it was not a repository. No files were written during discovery.
- **Limits** — No real-user interviews, independent competition verification, application tests or commits. [Suggested manual captures](01-understand/discovery.md) remain unverified.

## EFT-010 · Plan and initialize documentation

- **Date and interface** — 12 December 2026, Codex IDE session. The resumed workspace check was observed at 21:45 IST. Actual model and effort unknown. [Recommendation](model-usage.md) · [capabilities](capabilities-used.md).
- **Objective and authorization** — [Owner's actual approval excerpts](02-plan/approval.md). Keep the approved scope and TypeScript choice available to future sessions. Leave code, dependency installation and infrastructure untouched.
- **Approach and decisions** — Recheck workspace after interruption, create persistent instructions and planning files, consolidate IDs without renumbering, mark proposals separately and verify the resulting links. TypeScript was chosen over JavaScript. Supporting technology choices remain open. The proposed 54 hours use all of the minimum development allowance.
- **Files created** — Root AGENTS.md, README.md, GOALS.md, PLANS.md, BACKLOG.md, CHANGELOG.md and .gitignore. Product vision, roles, journeys, requirements and MVP scope under docs/product/. ADR 0001 and supporting technology options under docs/. The evidence folder includes its guide, index, development log, model log, capability register, readiness assessment, discovery and approval records and collection guidance for stages 03–08.
- **Commands** — Rechecked `pwd`, `ls -la`, `git status --short --branch`, `wc -lc`, `command -v python3`, `command -v node` and `node --version`. Created directories with `mkdir -p`, wrote Markdown and ignore rules with shell heredocs and `printf`, inspected with `wc -l docs/product/*.md`, `ls -A` and `find . -type f | sort`. Ran the read-only Node check below. Private attachment paths omitted.
- **Issues and recovery** — First run was interrupted before writing. Confirmed the empty workspace on resumption. Git was still uninitialized. Kept it that way. No commit or remote reference exists.
- **Limits** — No framework setup, application checks, independent review or deployment. [Manual capture instructions](02-plan/approval.md) are pending. Continue with [planning session 2.1](../PLANS.md).

### Documentation check

Run from the workspace root with Node.js. This checks document structure and cross-references only.

```sh
node <<'NODE'
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict')
const read = file => fs.readFileSync(file, 'utf8')
const roots = ['README.md','AGENTS.md','BACKLOG.md','CHANGELOG.md','GOALS.md','PLANS.md']
const files = roots.concat(...['docs','evidence'].map(dir =>
  fs.readdirSync(dir, {recursive:true}).filter(f=>f.endsWith('.md')).map(f=>path.join(dir,f))))
assert(fs.existsSync('.gitignore'))
let links = 0
for (const file of files) {
  const body = read(file).replace(/^```[^]*?^```/gm,'')
  assert(body.startsWith('# '), file)
  for (const [,dest] of body.matchAll(/\]\(([^)]+)\)/g)) {
    if (/^(https?:|#)/.test(dest)) continue
    assert(fs.existsSync(path.resolve(path.dirname(file),dest.split('#')[0])), file+' -> '+dest)
    links++
  }
  for (const [,id] of body.matchAll(/REQ-(\d+)/g)) assert(+id>=1 && +id<=108,file)
  assert(!body.includes('/Users/'), file)
}
const rows = [...read('docs/product/requirements.md').matchAll(/^\| REQ-(\d{3}) \| (Must|Should|Could|Later|Open) \|/gm)]
assert.deepEqual(rows.map(r=>+r[1]),Array.from({length:108},(_,i)=>i+1))
assert.equal(rows[86][2],'Open')
assert.equal((read('docs/product/user-journeys.md').match(/^\| J[1-6] \|/gm)||[]).length,6)
const parts=[...read('PLANS.md').matchAll(/^\| \d+ \| [\d–]+ \| (\d+) \|/gm)]
assert.equal(parts.length,10)
assert.equal(parts.reduce((sum,r)=>sum+Number(r[1]),0),54)
for (let i=1;i<=8;i++) assert(files.some(f=>f.startsWith('evidence/0'+i+'-')))
console.log(files.length,'Markdown files,',links,'local links, 108 ordered IDs, 6 journeys, 10 parts / 54 hours, 8 stage folders. PASS')
NODE
```

**Observed result, 12 December 2026** — PASS on local Node.js v24.16.0. Checked 27 Markdown files and 93 local links. Confirmed 108 ordered requirement IDs, six journey rows, ten proposed parts totaling 54 hours and all eight evidence stage folders. Spot-checked requirement boundaries with `grep`, reviewed the workspace with `ls -la` and inspected the check with `tail`. The priority mapping is a planning interpretation, recorded separately from owner approval. These checks do not validate application behavior.

## EFT-011 · Plan the frontend and submission calendar

**12 December 2026, 21:58 IST** · Codex IDE session. Actual model and effort unknown. [Recommendation](model-usage.md) · [Capabilities](capabilities-used.md).

The owner's message in this session follows, with formatting artifacts omitted.

> 1. Tailwind CSS
> 2. Yes, React, vite and typescript
> 3. I will try to complete all things and submit the project next month on 9th-10th of january 2027 before if completed early

- **Objective and method** — Read project instructions and recent decisions, record Tailwind CSS over CSS Modules or Material UI, then calculate a schedule for readiness on 9 January. Reserve 10 January as a fallback. The dates are an owner target. Official competition timing remains unverified.
- **Edits** — Added docs/decisions/0002-frontend.md. Updated ADR 0001, docs/technology-options.md, AGENTS.md, README.md, GOALS.md, PLANS.md, BACKLOG.md, CHANGELOG.md and the evidence index, capability, model and development logs.
- **Commands** — Inspected with `pwd`, `ls -la`, `cat`, `head` and `grep`. Used inline `node` to calculate day ranges, updated Markdown with `apply_patch`, and checked the calendar and documentation locally.
- **Constraint** — The old allocation put five hours into each of two individual days. Adjacent parts now share days with three hours allocated per day. Planning assumes approval by 14 December and daily availability. Implementation and publishing remain unapproved. No commit or application tests.
- **Observed results** — The Node documentation check above passed for 28 Markdown files, 109 local links, 108 ordered IDs, six journeys, ten parts totaling 54 hours and eight stage folders. An additional inline Node check matched every date range to its cumulative hours and verified 18 build days, eight reserve days, one fallback day and the approved tools in five planning documents.
- **Manual capture pending** — EasyFitTrack/Codex-Evidence/02-Plan/EFT-011-frontend-calendar.png. Show the owner response, decision and schedule, with actual model selection if visible. Keep any supported sanitized export private.

## EFT-012 · Frontend decisions and documentation checkpoint

12 December 2026 · Codex IDE session. Actual model GPT-6.2 Sol. Reasoning effort unverified. A medium effort is suitable for documentation consistency and Git checks.

The owner approved React Router, React Hook Form and Zod, and the initial React state, Context and Fetch plan. They asked to commit the docs and evidence alongside those decisions. The approval is recorded in [ADR 0002](../docs/decisions/0002-frontend.md). This entry is included in the corresponding local checkpoint.

Git reported no local repository. The initial `git init -b main` hit a filesystem restriction and succeeded with approval. A read-only `git ls-remote --symref` required network permission and then returned no remote refs. The checkpoint covers the root planning files, project docs, evidence and ignore rules. See the local Git log for the commit reference.

The Node documentation check passed for 28 Markdown files, 115 local links and 108 ordered requirements. A targeted `rg` scan returned no matches for common credential patterns or absolute home paths.

Manual capture pending. Save the owner approval and local commit summary as `EFT-012-docs-checkpoint.png` in EasyFitTrack/Codex-Evidence/02-Plan/. Show the actual model setting if visible.

The owner subsequently authorized pushing the checkpoint. `git push --set-upstream origin main` succeeded. `git rev-parse HEAD origin/main` and `git ls-remote --exit-code origin refs/heads/main` confirmed both ends at `a98eb696e49efebe5d0017b55f5608df66f91780`. The working tree was clean after the push.

## EFT-013 · Backend design proposal

13 December 2026, about 07:27 IST · Codex IDE session. Actual model GPT-6.2 Sol. Reasoning effort unverified. See [model usage](model-usage.md).

> Now we can move to the **backend architecture, authentication, database management and project folder structure**.

- **Objective and approach** — Extend the approved frontend and product scope into a reviewable backend proposal. Read the project plan, role matrix, requirements and acceptance journeys. Checked official documentation for sessions, database constraints and workspaces, plus OWASP guidance for authentication and CSRF.
- **Proposed choices** — Same-origin modular Express deployment, Mongoose over the native driver, MongoDB-backed browser sessions and npm workspaces. A managed identity option and separate hosting remain available. The deployment provider, actual versions, release mode and workflow details still need review.
- **Files** — Added docs/backend-architecture.md and linked it from README.md, PLANS.md, BACKLOG.md and docs/technology-options.md. Updated CHANGELOG.md and the evidence index, model, capability and development logs.
- **Checks** — Ran `git status --short --branch` before edits, inspected files with `rg` and `cat`, and edited with `apply_patch`. The Node check passed for 29 Markdown files, 127 local links, 108 requirement IDs and six journeys. It confirmed the four design sections and the absence of scaffold files. `git diff --check` passed. Application acceptance checks are proposed. No new commit.
- **Manual capture pending** — EasyFitTrack/Codex-Evidence/02-Plan/EFT-013-backend-design.png. Show the proposal, the eventual owner decision and the available model selection.

## EFT-014 · Synthetic competition data

13 December 2026, about 07:32 IST · Codex IDE session · GPT-6.3 Astra, effort unverified.

> currently we do not have need real users or gyms we will be adding dummy account so that we have credentials for all role and we will be multiple users and gym for in role so do as needed

- **Decision** — Use synthetic data for the competition. Chose 15 identities and four gyms as a working sample. Prepare the input and private operator sheet now. Import and exercise normal login during identity implementation after approval.
- **Files** — Added the roster and walkthrough in docs/demo/. Updated AGENTS.md, README.md, PLANS.md, BACKLOG.md, CHANGELOG.md, docs/backend-architecture.md and the evidence logs and index. The operator sheet stays local.
- **Checks** — Inspected the plan and scope with `cat`, `rg` and `git status`. Used `git check-ignore` before local generation. Inline Node checks verified 15 distinct private entries, owner-only filesystem permissions, Git exclusion and absence of the generated passwords in repository files. Checked four gyms, seven memberships, payment amounts, expiry offsets, two applications and role references. The documentation check passed for 30 Markdown files and 136 local links. `git diff --check` passed.
- **Limits** — Database import and sign-in checks are pending application setup. No new commit. For manual evidence save the decision and the role table as EFT-014-demo-roster.png under EasyFitTrack/Codex-Evidence/02-Plan/. Keep the credential sheet closed during capture.

## EFT-015 · Architecture approval and implementation review

13 December 2026, about 07:37 IST · Codex IDE session. GPT-6.3 Astra, actual effort unverified. The owner answered the backend architecture approval question with the following message.

> okay so do as you proposed

- **Decision** — Accept the proposed modular same-origin Express API, Mongoose and MongoDB sessions, Argon2id passwords, npm workspaces and synthetic demo. Prepare database relationships, API contracts and a build sequence for separate implementation approval.
- **Work** — Updated AGENTS.md, README.md, PLANS.md, BACKLOG.md, CHANGELOG.md, backend architecture, technology options, both decision records, MVP requirement references and evidence records. Added docs/api-contract.md and docs/implementation-plan.md.
- **Environment** — Used `git status --short --branch`, `cat`, `rg`, `node --version`, `npm --version` and `command -v`. Found Node 24.16.0 and npm 11.13.0. MongoDB and Docker executables were absent from the shell path. Reviewed MongoDB Memory Server setup and USDA FoodData Central documentation. Proposed a disposable local database with a first-use download.
- **Results** — Inline Node checks passed for 32 Markdown files, 160 local links, 108 requirement IDs, 41 unique planned method/path pairs, six journey references, all ten part estimates, seven demo memberships and two applications. Checked Markdown table structure and ran `git diff --check` successfully. These are documentation and fixture checks. Application behavior awaits implementation.
- **Manual capture pending** — EasyFitTrack/Codex-Evidence/02-Plan/EFT-015-implementation-review.png. Include architecture approval, the proposed Part 1 checks and the actual model selection if visible. Keep the operator login sheet private.

## EFT-016 · Stage 3, Part 1 foundation

13 December 2026 · Codex IDE session · GPT-6.3 Astra, effort unverified. Owner request recorded in the [build record](03-build/README.md). Objective was a local, testable shell with the approved MERN stack.

- Built root workspace scripts and strict TypeScript configs, apps/web, apps/api, Playwright configuration and tests/e2e. Updated the setup guide, plan, backlog, project instructions, requirement status and evidence. Used role previews so each link has a working destination before authentication.
- Ran npm install, npm audit fix, npm ls mongodb, npm ci, npm audit, npm run typecheck, npm test, npm run build, npm run test:e2e and npm run dev. See [test outcomes and fixes](04-test/README.md). Saved the three actual browser captures under 03-build.
- Local demo data is disposable. Account creation, sign-in and tenant authorization are Part 2. Git checkpoint and publication require owner authorization.

## EFT-017 · Stage 3, Part 2 identity

13 December 2026 · Codex IDE session · [Owner request, build and captures](03-build/README.md) · [Test results and fixes](04-test/README.md)

- Reviewed the plan, role matrix, architecture, API contract, demo roster and private sheet structure. Chose Node's built-in Argon2id to avoid another native installation. Installed express-session, connect-mongo and session types after checking peer compatibility. Retained the existing private credentials.
- Added API identity modules, session middleware, isolated provisioning, protected React screens and test fixtures. Updated the lockfile, server startup, browser configuration, [walkthrough](../docs/foundation-walkthrough.md), setup, API notes, plan, backlog and evidence.
- Ran npm view, npm install, npm run typecheck, npm test, npm run test:e2e, npm audit, git check-ignore, local HTTP and credential checks and git diff --check. Fixed the logout race. Profile forms and production security remain future work. No commit, push or deployment.

## EFT-018 · Stage 3, Part 3 profiles

13 December 2026 · Codex IDE session · [Request and captures](03-build/README.md) · [Results and fixes](04-test/README.md)

- Reviewed the role matrix, requirements, Part 3 plan, demo boundaries and API contract. Used a shared workspace to keep browser options and backend validation consistent. Chose editable training and coaching flows after sign-in so signup input cannot assign privileges.
- Changed the API models, importer, access checks and routes. Added profile forms, summaries, shared schemas, React Hook Form, tests and the expanded [file guide](../docs/foundation-walkthrough.md). Updated the setup, milestone, scope notes, API details and evidence.
- Ran npm install, npm ls, npm run typecheck, npm run build, npm test, npm run test:e2e, a lockfile dry run, npm audit, a development proxy smoke test and git diff --check. Inspected desktop and mobile captures. Local changes remain uncommitted. No deployment.

## EFT-019 · Stage 3, Part 4 gym verification

13 December 2026 · Codex IDE session · [Owner request and captures](03-build/README.md) · [Test record](04-test/README.md)

- Reviewed the J2–J3 contract and implemented fictional references and site-check notes. Membership plans are embedded with listing revisions so approval publishes the exact reviewed terms. Discovery filters and membership actions remain in their planned parts.
- Updated the shared contract, database setup, importer, identity checks, gym API, account screens, business forms, browser routes, tests, guide and planning records. Moved the earlier synthetic grant test to two accounts without seeded ownership.
- Ran npm run typecheck, npm test, npm run test:e2e, npm audit, HTTP probes and git diff --check. Inspected Chrome screenshots. No Git checkpoint or deployment.

## EFT-020 · GitHub checkpoint for Parts 1–4

13 December 2026 · Codex IDE session · Owner request “now commit and push the changes and also in evidence”.

- Reviewed Git status, origin, staged paths, ignore rules and the staged diff. An initial local-path scan matched a literal path-check example across lines. Restricted that pattern to a single path and confirmed zero credential matches across 95 indexed files.
- Ran npm run typecheck, npm test and npm run test:e2e. The build, 22 API checks and ten Chrome tests passed. Used git add, git diff --cached --check, git commit and git push origin main. Verified the remote SHA with git ls-remote and git rev-parse.
- [Implementation commit and replay instructions](07-ship/README.md) cover EFT-016 through EFT-019. Recorded the confirmed remote revision in this separate evidence commit.

## EFT-021 · Search approved gyms

13 December 2026 · Codex IDE session · Owner request “Let's continue with stage 3 part 5” in the private project conversation.

- Reviewed J4, Q4 and the discovery contract. Used the published revision for both filtering and display. Kept the demo area-based because the roster has no reliable coordinates. Kept the distance editable from the directory through the existing profile form.
- Extended the public gym API, React navigation, shared data loading, profile editing, UI styles and tests. Updated the [file guide](../docs/foundation-walkthrough.md), requirements coverage, project status and API contract. Corrected the Riverline guide price against the roster.
- Ran `npm run typecheck`, `npm test`, `npm run test:e2e` and `git diff --check`. Reviewed desktop and mobile Chrome captures and restored strict owner query handling after diff review. See the [build](03-build/README.md) and [test results](04-test/README.md). No commit, push or deployment for this task.

## EFT-022 · Local startup and private configuration

13 December 2026 · Codex IDE session · Sanitized request from the private project conversation to resolve a Vite directory import error, load MongoDB settings from a private environment file and use only free services.

- Compared the live Vite imports and API responses. The directory module was already present and served successfully. The API returned 404 for discovery. The original processes subsequently exited. Started a fresh combined server once both ports were free.
- Moved shared role metadata out of the React component module. Added an optional API-only MongoDB configuration loader, a public template, tests and [setup instructions](../README.md#configuration-and-troubleshooting). Kept the generated demo URI because no external database was configured. Recorded the free-service requirement in AGENTS.md, GOALS.md and PLANS.md.
- Ran type checking, API and browser tests, a live Chrome check, Git ignore and diff checks. See [test results](04-test/README.md). No paid service, external database connection, deployment or Git checkpoint.

## EFT-023 · Atlas connectivity

13 December 2026 · Codex IDE session · The owner configured a private MongoDB URI and confirmed the free cluster and network access.

- Adjusted the ignored root environment file for external mode and selected the project database. Verified the configuration without displaying the connection string.
- Used Node and Mongoose with automatic collection and index creation disabled. The read-only ping succeeded and the selected database returned zero collections. Closed the probe connection. No external data was written. The running process still uses its disposable local database. External mode skips automatic demo provisioning.

## EFT-024 · Publish the previous work

13 December 2026 · Codex IDE · The owner requested a commit and push of all previous changes before the next part. Checked the origin, Git ignore rules and indexed files. Ran `npm run typecheck`, `npm test`, `npm run test:e2e` and `git diff --cached --check`. Staged the reviewed files, committed, pushed to main and verified the [published commit](07-ship/README.md) with `git rev-parse HEAD` and `git ls-remote origin refs/heads/main`. The working tree was clean immediately after publication.

## EFT-025 · Review Stage 2.6 and report every stage

13 December 2026 · Codex IDE · Owner request in the private project conversation to start Stage 2 Part 6 and provide status for all parts.

- Used planning session 2.6 for the API review. Compared the [contract](../docs/api-contract.md) with Express routing, the session checks, validation schemas and existing tests. Corrected the scope of token headers, documented error recovery and review transitions, and added a proposed target update to cover J1.
- Documented proposed membership requests, payment retries, owner isolation and expiry. Kept Q5 open. The Stage 3 membership build remains pending. Added the [eight-stage tracker](../PLANS.md#eight-stage-status).
- Ran type checking and the API suite. See [test results](04-test/README.md). No new application behavior, database migration or deployment.

## EFT-026 · Membership management

13 December 2026 · Codex IDE · Owner request “Lets start with stage 3 part 6” and follow-up choices in the private project conversation.

- Built the [J4–J5 flow](../docs/api-contract.md#request-decision-and-payment) using the shared gym plan schema, scoped membership APIs, owner and personal screens, and seven disposable examples. Used explicit server-side dates, unique indexes and conditional updates instead of a scheduled expiry job. Treated zero-priced plans as trials and kept owners from requesting their own gym.
- Added a disposable development command. Preserved the existing dev process, private settings and external database. Used a separate compiled local preview. Ran type checking, API tests, browser tests, a live sign-in check and screenshot review. [Results and fixes](04-test/README.md) include the initial failures.
- Updated the project status, API and file guide. The next build part is workouts. No commit, deployment, paid integration or external data import for this task.

## EFT-027 · Publish Stage 3 Part 6

13 December 2026 · Codex IDE · Owner request “commit and push and start with next part”. Checked origin, staged paths, private exclusions, credential patterns and `git diff --cached --check`. Repeated type checking, API tests, build and Chrome tests. Committed and pushed to main, verified the [GitHub revision](07-ship/README.md) and confirmed a clean tree.

## EFT-028 · Stage 3 Part 7 personal workouts

13 December 2026 · Codex IDE · Continued the same request using the next item in the [build plan](../docs/implementation-plan.md). Implemented shared exercise rules, embedded workout snapshots, three protected API routes, a responsive personal editor and dated history. Chose an in-code catalogue for the fixed demo library. Used IST for entry and display, UTC for storage and one save key per draft. Kept templates, streaks, nutrition and weight charts outside this part.

Ran `npm run typecheck`, `npm test`, `npm run test:e2e` and `git diff --check`. Reviewed the [Chrome captures](03-build/README.md), corrected the exercise picker timing and repeated the [browser suite](04-test/README.md). Started an isolated compiled preview on port 3019. No external data import, deployment or commit of Part 7.

## EFT-029 · Publish Part 7

13 December 2026 · Codex workspace · Ship. Owner request excerpt from the private project session — “commit all uncommited files and push it”. Checked the pending files and tests, excluded ignored secrets, committed all previous changes, pushed and compared remote main to local HEAD. [Verified checkpoint and commands](07-ship/README.md).

## EFT-030 · Personal nutrition and progress

13 December 2026 · Codex workspace · Build and test. Owner request excerpt from the same private session — “start with next part”. Followed Stage 3 Part 8. Selected a small local USDA catalogue with documented servings so the demo runs without an external service. Kept manual targets and private, account-scoped histories. Added shared calculations, six routes and two personal screens. [Files, data sources and demo steps](../docs/foundation-walkthrough.md#check-part-8-in-a-browser) · [Test failures and fixes](04-test/README.md) · [Screenshots and pending captures](03-build/README.md). Local work after the Part 7 push. No deployment.

## EFT-031 · Trainer recruitment

13 December 2026 · Codex workspace · Build and test. Private session excerpt — “complete the part 9 and 10 and commit and push complete stage 3 uncommited data”. Isolated Part 8 in local commit `ccd088a`. Added six [hiring endpoints](../docs/api-contract.md#hiring--implemented--j6), shared validation, owner and trainer interfaces, a professional snapshot and both synthetic vacancy policies. Used the published listing to keep later private edits separate. Accepted candidates do not receive staff privileges. [Screens and files](../docs/foundation-walkthrough.md#check-part-9-in-a-browser) · [Checks](04-test/README.md).

## EFT-032 · Integration and scope freeze

13 December 2026 · Codex workspace · Build, test and review. Same private request as EFT-031. Connected six journeys with fresh registration, independent browser contexts and the existing synthetic roster. Exercised reimport on one replica, then restarted with a fresh disposable replica and the same temporary credentials. Extended expiry regression to real saved synthetic logs. Added strict type checks for the browser suite. [Outcome and fixes](04-test/README.md#eft-032--integration-and-reset--13-december-2026) · [File guide](../docs/foundation-walkthrough.md#check-part-10-in-a-browser) · [Deferred work](../docs/product/mvp-scope.md#stage-3-freeze).

## EFT-033 · Stage 3 source delivery

13 December 2026 · Codex workspace · Ship. Owner requested all pending Stage 3 changes be committed and pushed. Kept nutrition, hiring and the integrated rehearsal in separate commits for debugging. [Checkpoint record and verification](07-ship/README.md). This is source delivery only. Hosting and competition submission remain separate.

## EFT-034 · Stage 4 local release testing

13 December 2026 · Codex workspace · Test. Private session excerpt — “Start with next stage”. Used a separate local clone of the pushed Stage 3 revision, fresh npm cache and a disposable database. Tested the baseline, added targeted regressions and reproduced stale headers, a stale branch view and out-of-order account checks. Updated the shared authentication middleware and client identity handling. Repeated the focused browser tests and ran the complete suite with the local changes. [Results, limitations and retest commands](04-test/README.md#eft-034--stage-4-release-tests) · [Source guide](../docs/foundation-walkthrough.md#stage-4-access-checks). No commit, push or deployment for this task.

## EFT-035 · Development port conflict

13 December 2026 · Codex workspace · Test and fix. Owner error excerpt from the private session — “Port 5173 is already in use”. Observed an older EasyFitTrack server on both default ports. Changed the [launcher](../scripts/dev.mjs) and [origin check](../apps/api/src/middleware/security.ts) to keep each frontend and API paired. Preserved running processes and tested with disposable data. [Results](04-test/README.md#eft-035--development-port-conflict).

## EFT-036 · Stage 5 local review

13 December 2026 · Codex workspace · Review. Owner request from the private session — “Complete the stage 5”. Reviewed the Stage 4 access changes separately, tested two live owner sessions and inspected the four roles in Chrome. Reproduced and fixed four findings. Used same-origin invalidation with server revalidation to avoid passing personal data between windows. Focus checks remain available when the browser lacks BroadcastChannel. Extended the contrast checks after a registration-only pass missed an override in the tracker styles. [Review report, commands, limitations and screenshots](05-review/README.md) · [Reproduction guide](../docs/foundation-walkthrough.md#stage-5-review-checks). Local working tree only. No commit, push, deployment or new dependency.

## EFT-037 · Demo login

13 December 2026 · Codex workspace · Private request “Getting issues in login”. The screenshot showed login failures on the default launcher with external configuration. Verified member2 on the separate demo in Chrome. The [readiness response](../apps/api/src/app.ts) now sends only a boolean X-Demo-Accounts flag alongside the existing status. [Sign-in](../apps/web/src/features/auth/Account.tsx) offers sample accounts only after confirmation. No external seed or credential change. Tested both flag values with Supertest and simulated external mode in Chrome. Verified the updated demo badge, member2 workspace and logout locally. Typecheck, npm test (54) and npm run test:e2e (28) passed.

## EFT-038 · Local source checkpoint

13 December 2026 · Codex workspace · Ship. Owner request excerpt — “commit all the changes we have done after updated evidences”. Reviewed pending source changes and three synthetic screenshots, reconciled test totals and recorded the [local checkpoint](07-ship/README.md#eft-038--local-review-checkpoint). The owner plans to expand the application next. Feature selection remains open.

## EFT-039 · Landing page and dashboard plan

14 December 2026 · Codex workspace · Plan. Owner excerpt from the private session — “create a complete implementation plan for it only”. Used four private screenshots as layout references. Compared existing routes, theme variables, sidebar behavior, access checks and browser tests. [IP-01](../docs/landing-dashboard-plan.md) proposes eight increments with a shared desktop sidebar and a mobile drawer. The [change record](../BACKLOG.md#cr-001--landing-page-and-dashboard-navigation) preserves the existing release scope. No source images, personal data or credentials were copied. A local document check verified 370 relative link targets across nine Markdown files and confirmed that the eight estimates total 16–24 hours. `git diff --check` passed. Application source and tests are unchanged. No application test run, commit or deployment for this planning task.

### MANUAL EVIDENCE REQUIRED

- [ ] Save the proposed layout and checkpoint table as `EasyFitTrack/Codex-Evidence/02-Plan/EFT-039-plan.png`. If a sanitized export is supported, save `EFT-039-plan.md` there. Exclude the supplied screenshots and private details. UI captures belong to later implementation work.

## EFT-040 · Landing page and shared navigation

14 December 2026 · Codex workspace · Build and test. Owner request excerpt — “start with the 1.1 to 1.3 in once”. Implemented the first three parts of [IP-01](../docs/landing-dashboard-plan.md). The landing page offers member, trainer and owner signup and sign-in, FAQs, and illustrative examples. The authenticated shell uses a 30/70 desktop split and a drawer below 1024px. Existing feature panels render in the main area. The owner URL includes the selected gym so sidebar navigation and refresh keep the branch in view. The dashboard overview cards are scheduled for Parts 1.4 onward.

- `npm run typecheck` passed. `npm test` passed all 54 API tests. The final `npm run test:e2e` passed both builds and 29 Chrome tests, including all 15 demo sign-ins and J1–J6. Browser assertions cover signup paths, the private reviewer entry, sidebar widths, branch persistence and keyboard dismissal.
- One browser run reached the demo sign-in rate limit. Moved layout assertions into existing authenticated journeys to reuse their sessions, and waited for the dashboard before opening the drawer. Kept the API rate limit and permissions in place.
- Checked horizontal fit at 320, 375, 768, 1023, 1024, 1280 and 1440 pixels in both themes on the landing and member pages. Used only the local synthetic demo. [Landing](03-build/EFT-040-landing.png) · [Desktop sidebar](03-build/EFT-040-sidebar.png) · [Mobile drawer](03-build/EFT-040-drawer.png). Physical devices and screen readers were outside this check.

### MANUAL EVIDENCE REQUIRED

- [ ] Save the three captures above in `EasyFitTrack/Codex-Evidence/03-Build/` as `EFT-040-landing.png`, `EFT-040-sidebar.png` and `EFT-040-drawer.png`. They show the public entry, desktop split and light-theme menu. If a sanitized export is supported, save it there as `EFT-040-build.md`.

## EFT-042 · Public guides and contact inbox

14 December 2026 · Codex workspace · Build, test and review. Owner excerpt from the private session — “Add a contact form in every pages common home page, other details pages”. [CR-002](../BACKLOG.md#cr-002--public-guides-and-contact-inbox) revises the [public site](../docs/landing-dashboard-plan.md). Used one shared guide layout and form for the three roles. The homepage introduces the product, includes a role preview and explains both sides of membership activation. The simplified header keeps gym discovery in the hero.

- [Web form](../apps/web/src/features/contact/ContactForm.tsx) → [shared validation](../packages/profiles/contact.ts) → [API](../apps/api/src/modules/contact/routes.ts) → MongoDB → [reviewer inbox](../apps/web/src/features/contact/ContactInbox.tsx). The service accepts anonymous submissions with CSRF protection, rate limits and retry IDs. Only current platform reviewers can read and resolve messages. The source page gives context without assigning a role.
- Type checking caught a missing empty demo collection count and a widened test fixture. Corrected both. Localhost initially failed with EPERM in the sandbox. The local rerun of `npm test` passed 57 tests, including malformed requests, replay handling, denied accounts, revoked review access, competing decisions and pagination.
- A first browser run hit the sign-in limit and timed out locating the status filter. Shared the existing reviewer journey and selected the status control by its accessible role. Preserved the rate limits. Final `npm run typecheck` and `npm run test:e2e` passed, including both builds and 31 Chrome tests. Checked four public pages at 320, 393, 768, 1024 and 1440 CSS pixels in both themes. Retried a lost response, opened the message in the mobile drawer workflow, marked it resolved and checked the archive after refresh.
- [Homepage](03-build/EFT-042-home.png) · [Member guide](03-build/EFT-042-guide.png) · [Contact inbox](03-build/EFT-042-inbox.png). Local synthetic data only. Physical devices and screen readers remain unchecked. The demo accepts fictional .test addresses, sends no outbound mail and clears its disposable database on restart. No release, commit or deployment for this task.

### MANUAL EVIDENCE REQUIRED

- [ ] Save the linked public page, guide example and expanded synthetic inbox captures in `EasyFitTrack/Codex-Evidence/03-Build/` using their EFT-042 filenames. If a sanitized export is supported, save `EFT-042-build.md` there. Exclude login sheets, real messages and personal account data.

## EFT-043 · FAQ and contact styling

14 December 2026 · Build and test. Redesigned the FAQ as expandable cards with animated answers and restyled the shared contact form in both themes. The category field progressively enhances the native picker. Motion follows the device preference.

TypeScript and both builds passed. The first Chrome run exposed a test that left light mode selected for the next page. The final run passed all 31 tests, including keyboard expansion and dismissal, contact submission through inbox resolution and viewport checks in both themes.

### MANUAL EVIDENCE REQUIRED

- [ ] Save the [expanded desktop FAQ](03-build/EFT-043-faq.png) and [open mobile contact dropdown](03-build/EFT-043-contact.png) in `EasyFitTrack/Codex-Evidence/03-Build/` with their EFT-043 filenames.

## EFT-044 · Four dashboard views

15 December 2026 · Codex workspace · Build, test and review. Owner excerpt from the private conversation — “professional looking UI with sidebar open and close button”. The owner also requested themed scrolling, animations and all four dashboard parts through integration. Baseline `5386ee7`. [IP-01](../docs/landing-dashboard-plan.md) and [CR-001](../BACKLOG.md#cr-001--landing-page-and-dashboard-navigation) cover the local update.

| Part | Implemented and checked locally |
| --- | --- |
| 1.4 · Member | [PersonalOverview](../apps/web/src/features/dashboard/PersonalOverview.tsx) and [ProfilePanel](../apps/web/src/features/profiles/ProfilePanel.tsx) keep setup for new users. Returning users see their goal, latest workout, nutrition for the India calendar day and membership preview. A failed nutrition request can be retried in place. The three shortcuts open the existing workout, food and weight editors. |
| 1.5 · Trainer | The professional overview separates gym opportunities and application decisions from personal logs. [Recruitment](../apps/web/src/features/recruitment/Recruitment.tsx) reads its active filter from the URL. Tested reload, eligibility, acceptance and switching back to the same private history. |
| 1.6 · Gym owner | [Business](../apps/web/src/features/gyms/Business.tsx) keeps the selected gym in the URL. Verified plans, application eligibility, pending requests, offline payment and revoked access. The overview shows request counts up to ten, then 10+ for additional records. |
| 1.7 · Admin | The private queue counts authorized review summaries and filters by status. Open a row to fetch evidence. Preserved confirmation, required rejection reason, separate inbox and session expiry handling. |
| 1.8 · Integration | [DashboardLayout](../apps/web/src/features/dashboard/DashboardLayout.tsx), [navigation](../apps/web/src/features/dashboard/navigation.ts) and [styles](../apps/web/src/features/dashboard/dashboard.css) replace the old split with a 244–284px collapsible desktop sidebar. Only the open or closed preference is saved. Below 1024px a modal drawer shares the same links. Both support themed scrolling. Reduced motion removes transitions and entrance effects. |

**Checks and fixes**

- `npm test` passed 57 API tests across nine files. `npm run test:e2e` built the production app and passed all 31 Chrome tests including [J1–J6](../tests/e2e/journeys.spec.ts). The first run exposed a collapsed aside still matched by role. Added explicit hidden state alongside inert. A rerun read the sidebar width mid-transition after a resize. The [branch test](../tests/e2e/gyms.spec.ts) now waits for the expected 19% width at 1440px, checks focus, full-width collapse and reload, then checks reopening against that width.
- [Layout coverage](../tests/e2e/identity.spec.ts) includes all 15 demo logins and each of four role overviews in both themes at 320, 375, 768, 1023, 1024, 1280 and 1440 CSS pixels. Checked reflow at 640px and with 200% root text size, plus independent navigation scrolling and keyboard access at 400px height. [Keyboard checks](../tests/e2e/review.spec.ts) cover reduced motion, focus, drawer dismissal, retry and review filters. TypeScript flagged an unsupported method on a generic Node in test cleanup. Switched to removing it through its parent. `npm run typecheck` passed.
- Used local synthetic fixtures and existing APIs. No new services, permissions or database changes. Membership, vacancy and application previews use one page and link to full views. Physical phones, assistive technology and native browser zoom remain manual checks. No commit, push, deployment or Drive upload for this task.

**MANUAL EVIDENCE REQUIRED**

- [ ] Archive [EFT-044-member.png](03-build/EFT-044-member.png), [EFT-044-trainer.png](03-build/EFT-044-trainer.png), [EFT-044-owner.png](03-build/EFT-044-owner.png) and [EFT-044-admin.png](03-build/EFT-044-admin.png) in the private `EasyFitTrack/Codex-Evidence/03-Build/` folder. These show the four desktop overviews with synthetic accounts.
- [ ] Archive [EFT-044-closed.png](03-build/EFT-044-closed.png) showing the full-width owner view, [EFT-044-mobile.png](03-build/EFT-044-mobile.png) showing the light phone layout and [EFT-044-drawer.png](03-build/EFT-044-drawer.png) showing menu focus. If a sanitized export is supported, save it as `EFT-044-build.md` in the same folder. Exclude credentials and private source material.

## EFT-045 · Chat implementation plan

18 December 2026 · Plan · Codex workspace · Owner request excerpt from the private session, “create a implementation plan for chat feature”.

- Reviewed the [original build](../docs/implementation-plan.md), [dashboard handoff](../docs/landing-dashboard-plan.md), role and expiry requirements, current API, dashboard routing and demo roster. Application acceptance creates no employment. An active owner grant would give a trainer excessive permissions.
- Proposed [nine independently testable parts](../docs/chat-implementation-plan.md) beginning with a separate gym staff record. Recommended same-origin HTTP writes and server-sent change signals to reuse existing session checks without adding Socket.IO. Updated [CR-003](../BACKLOG.md#cr-003--private-gym-chat) and [the resume point](../PLANS.md).
- Owner follow-ups in the same session included “Either can start”, “Owner invites an accepted applicant and the trainer confirms” and “The same chat with no old messages restored”. The final clarification supersedes the draft that combined gyms. One pair has independent chats at different gyms. Recorded the [15-day read-only window](../docs/chat-implementation-plan.md#expiry-timeline), renewal and rejoining checks in the plan, [requirements](../docs/product/requirements.md#chat-decisions--18-december-2026), [roles](../docs/product/user-roles.md), [scope notes](../docs/product/mvp-scope.md) and [change log](../CHANGELOG.md).
- `git log -1 --oneline` identified baseline `77d2ed7`. After the final clarification, `git diff --check` and local `python3` checks passed for whitespace, 73 changed or new Markdown links, requirement numbering, part order, the 23–32 hour total, demo roster assumptions and the example cutoff in India time. No application code changed or runtime tests ran. No commit, push or upload.
- See [model recommendation](model-usage.md), [capabilities](capabilities-used.md), [index](evidence-index.md) and [scorecard](competition-scorecard.md). This planning task adds no implementation or release decision.

**MANUAL EVIDENCE REQUIRED**

- [ ] Save the delivery table and first staff workflow checks as `EasyFitTrack/Codex-Evidence/02-Plan/EFT-045-chat-plan.png`. If a sanitized export is supported, save `EFT-045-chat-plan.md` beside it. Exclude credentials, private prompts and unrelated tabs.

## EFT-046 · Private gym chat

18–19 December 2026 · Build and verification · Codex workspace. The owner requested the planned chat for members, trainers and gyms, then shared member and trainer screenshots for the interface. The chat build is in `e060dd0`. The screenshots informed the split inbox, centered empty state and labeled Send button. The trainer inbox filters between members and owners in the selected gym. Independent coaching messages remain a separate product decision.

- Staff confirmation grants access only at the selected gym. Either eligible participant may start a member–trainer chat, and owners have a separate staff inbox. Expiry starts a 15-day read-only window. Renewal activated at or after the cutoff opens the same conversation with an empty history. The old messages remain in storage in external mode pending a retention policy. The disposable demo resets on restart. [Implementation and permissions](../docs/chat-implementation-plan.md) · [Demo walkthrough](../docs/demo/README.md#private-chat-walkthrough)
- The build passed 62 API checks, including branch isolation, exact expiry and renewal cutoffs, duplicate-safe retries and live logout. Two separate browser sessions exchanged replies through Vite. The live service uses one API process. [API checks](../apps/api/tests/chat.test.ts) · [API contract](../docs/api-contract.md)

- Type checking and the production build passed. The first browser run passed 33 of 34 tests. Chrome closed during a nutrition test that passed in isolation and in the second full run. That second run passed 32 of 34 tests. It reported a closed context in onboarding and a detached frame in keyboard registration. Both passed in the first run. All three chat tests and the six connected journeys passed in both runs. The full Chrome run remains intermittent on this Mac. After the final theme and keyboard-focus changes, all three chat tests passed again and produced the updated screenshots.

**MANUAL EVIDENCE REQUIRED**

- [ ] Archive the synthetic [member inbox](03-build/EFT-046-member.png), [trainer inbox](03-build/EFT-046-trainer.png), [owner inbox](03-build/EFT-046-owner.png) and [mobile conversation](03-build/EFT-046-mobile.png) under `EasyFitTrack/Codex-Evidence/03-Build/`. Save a sanitized `EFT-046-build.md` beside them if export is available.
