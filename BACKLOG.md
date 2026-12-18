# Backlog and decision queue

The [requirements register](docs/product/requirements.md) preserves product intent. The [approved scope](docs/product/mvp-scope.md) governs priority. [Stage 4 testing](evidence/04-test/README.md#eft-034--stage-4-release-tests) and the [Stage 5 local review](evidence/05-review/README.md) passed after fixes. Keep the [frozen demo scope](docs/product/mvp-scope.md#stage-3-freeze) stable. Carry the session refresh behavior, local-only data and testing limits into the Stage 6 guide. See the [development plan](PLANS.md).

## Decisions to resolve

| ID | Decision and impact | Resolve by |
| --- | --- | --- |
| Q1 | The owner targets 9–10 January 2027 or earlier. Verify the official cutoff separately, confirm holiday availability and agree how to handle overruns. Protect the eight-day reserve. | Before locking the schedule |
| Q2 | Part 3 uses a Train or Coach choice, one personal identity and editable profiles. Review real-user recovery, administrator MFA and production session settings separately. | Before any public rollout |
| Q3 | Use fictional trainer verification flags for the demo eligibility checks. The local review flow accepts fictional references or site-check notes. Before real onboarding, resolve evidence retention, deletion, alternative verification and disputes. | Before real onboarding |
| Q4 | Review the demo defaults of partial area and name search, inclusive maximum plan price and an editable distance preference. Resolve coordinate sourcing, location consent and address visibility before distance matching. | Before location services |
| Q5 | The owner confirmed one free trial per person per gym, renewal after expiry, IST calendar months with month-end clamping, and cash, UPI, card or bank transfer. The demo records full payment and the confirming owner. Refunds and formal proof of payment remain open. | Before expanded accounting |
| Q6 | The demo uses [USDA entries and documented portions](docs/foundation-walkthrough.md#check-part-8-in-a-browser). Review additions, target calculations, nutrition streak tolerances, rest days and injury breaks. | Before expansion, estimates and streaks |
| Q7 | Either participant can start eligible same-gym chat. Agree review eligibility for visits, trials and anonymity, marketplace visibility and independent enquiries separately. | Before reviews and marketplace messaging |
| Q8 | The [gym-specific history and renewal rules](docs/chat-implementation-plan.md#expiry-timeline) are settled. Decide storage retention, unresolved tickets after grace, staff rehire policy and plan revisions separately. | Before the relevant communication feature |
| Q9 | Define offline claim verification, opt-in channels, reminder timing and cost limits. Decide if QR follows manual attendance. | Before offline operations |
| Q10 | Validate use cases with actual members, owners and trainers. Record evidence before making market claims. | During discovery validation |

## Deferred work grouped by dependency

| Group | Next opportunity | Depends on |
| --- | --- | --- |
| Operations | Manual check-in, offline registration, reminders, then branch access and staff duty controls | Membership dates, permission checks, ownership verification |
| Personal fitness | Basic templates, two streaks, reviewed target estimates, then recipes, moderation, scanning and richer metrics | Reliable units, food sources and history |
| Marketplace | Trainer search, reviews, comparison, verification badges and sponsored labels | Verified relationships, privacy and moderation |
| Coaching | Chat, announcements, support, assignments, plan copies and independent packages | Separate purpose-specific permissions, expiry and consent |
| Business | Cash records, salaries, receipts, attendance insights, branch reports and exports | Audit history, complete payment and attendance inputs |
| Expansion | Subscription services, online payments, mobile, wearables and AI | Separate product, security, cost and release approval |

## Risks to track

| Risk | Response |
| --- | --- |
| Development time exceeds 54–72 hours | Check capacity after each part. Do not pull optional work forward. Request scope review before changing priorities. |
| A role or branch switch leaks records | Deny ungranted access in backend operations. Test two unrelated gyms and a shared trainer. |
| Sensitive health, location or identity information is exposed | Collect the minimum, separate private evidence, review access and retention, sanitize logs and demo data. |
| Payment or expiry is misrepresented | Preserve agreed price, separate approvals and payments, test repeated actions and time boundaries. |
| Unreliable measurements or financial analytics | Record provenance, reject ambiguous conversions, separate cash flow from profit and avoid unsupported occupancy figures. |

## Requirement change log

### CR-001 · Landing page and dashboard navigation

14 December 2026 · [IP-01](docs/landing-dashboard-plan.md) · Parts 1.1–1.3 implemented locally on owner request. 15 December 2026 · The owner replaced the fixed split with collapsible, themed navigation and restrained movement. Parts 1.4–1.8 are complete locally. [EFT-044](evidence/development-log.md#eft-044--four-dashboard-views) covers all four roles. The competition release decision remains open.

- Help visitors choose a member, trainer or gym owner starting point. Give signed-in users, including the private reviewer, consistent navigation and more working space.
- Reuse React Router, the existing themed components, session checks and gym selection. Keep admin off public role navigation and preserve per-gym permissions. Use synthetic examples only.
- Moderate complexity, estimated 16–24 hours over 4–8 working days. Suggested delivery is an incremental UI update after the reviewed baseline. Reassess after the shared layout, protect the eight-day testing reserve and plan new business features separately.
- Related requirements include REQ-001–009, 012–016 and 020–023. See the plan for the affected tracking, marketplace and membership journeys.

### Recording future changes

The baseline and subsequent planning decisions are recorded in [CHANGELOG.md](CHANGELOG.md). The release scope is unchanged. For a new request record an ID, date, purpose, affected users, value, dependencies, security/privacy, complexity, deadline effect, proposed release, owner decision and linked requirements. Preserve earlier decisions when superseded.

### CR-002 · Public guides and contact inbox

14 December 2026 · Requested by the owner after CR-001. Visitors need to understand the product, compare three roles and ask for help without signing in. Platform reviewers need to handle website messages privately. The four public pages reuse existing account flows. The inbox uses the current reviewer permission, session checks, Zod and MongoDB. Only fictional contact data belongs in the demo. Never copy a complaint to a gym.

Medium complexity due to anonymous input, retry safety and private records. Implemented locally ahead of Part 1.4 with no new services or changes to the January testing reserve. Review for inclusion after the frozen Stage 3 baseline. Before real use decide retention, sender verification, abuse controls and reply delivery. Gym tickets remain a separate future workflow.

### CR-003 · Private gym chat

18 December 2026 · The owner requested the [IP-02 plan](docs/chat-implementation-plan.md). Members need timely answers from any current trainer at their gym, including trainers outside a personal assignment. Owners and trainers need a separate channel for staff conversations. See REQ-059–060, 067, 074–075, 077–085, 103 and 113–115 in the [register](docs/product/requirements.md).

- Depend on branch-specific employment, valid membership dates, owner grants and live session checks. Protect messages and unread counts on every request and event. Chat grants no access to health data. Gym tickets, confidential complaints and announcements remain separate.
- High complexity due to expiry, revocation and concurrent delivery. Estimate 23–32 hours over 6–11 working days. Propose a local synthetic follow-up, with separate review before competition inclusion. Defer the staff inbox first if needed to protect the 2–9 January reserve.
- The owner [confirmed](docs/chat-implementation-plan.md#confirmed-decisions) trainer invitations, two-way initiation and one conversation per pair per gym. Chat becomes read-only at expiry. A renewal within 15 days preserves messages. After the cutoff, the person rejoins as a new gym member with an empty history in the same conversation. The [local implementation](evidence/development-log.md#eft-046--private-gym-chat) is complete. Competition inclusion and long-term storage policy remain open.
