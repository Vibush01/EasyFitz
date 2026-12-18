# Competition release scope

**Approved by the product owner on 12 December 2026.** The [implementation plan](../implementation-plan.md) records delivery of the ten build parts. This page governs release priority where a [product requirement](requirements.md) spans multiple phases.

## Dashboard follow-up · 15 December 2026

[IP-01.4–1.8](../landing-dashboard-plan.md) covers REQ-111–112 in the local demo. These presentation and navigation changes use the existing permissions and data. The baseline below remains the release reference. New product capabilities and the final release decision stay separate.

## Stage 3 freeze

The 13 December 2026 build includes the Must have features below for the synthetic demo. The linked [acceptance rehearsal](../../tests/e2e/journeys.spec.ts) and [results](../../evidence/04-test/README.md#eft-032--integration-and-reset--13-december-2026) define the regression baseline. During release testing, prioritize reproducible failures in these journeys, privacy, usability and setup. Keep optional additions in the [backlog](../../BACKLOG.md).

- The app uses fictional accounts, verification, payments and applications. Trainer verification comes from demo flags. Acceptance records a decision without creating staff permissions.
- Gym results use text and price filters. A preferred radius can be saved. Distance matching needs coordinates.
- Nutrition uses manual targets and 11 sourced foods. Personal records are private and the local demo resets on restart.
- Hiring updates are fetched on refresh. Employment onboarding and real credential processing are outside this demo.
- The tests cover local Chrome and a disposable replica. A [clean Stage 3 installation and local access checks](../../evidence/04-test/README.md#eft-034--stage-4-release-tests) passed. A [separate local review](../../evidence/05-review/README.md) covered permissions, keyboard use, contrast and mobile layouts. Final release verification, recovery, CI and submission remain open.

## Must have

| Area | What must work for the demo | Key references |
| --- | --- | --- |
| Identity | Register, log in and out, enforce protected access and isolate users and gyms on the server. | [Roles](user-roles.md) |
| Profiles | Conditional member, trainer and owner forms. Edit preferences and switch member/trainer dashboards without changing identity. | REQ-003–009, 013–016 |
| Experience | Responsive neon green design with dark and light modes and essential dashboards per role. | REQ-001–002 |
| Personal fitness | Basic exercise library, workout and set logging, workout history, body weight and a progress visualization. | REQ-028–030, 032, 036 |
| Nutrition | Manual targets, basic food logging and daily summaries with traceable data. No unreviewed calculated targets. | REQ-039–043, 048 |
| Gym and administration | Owner gym registration, private setup, basic profile and plans. Protected administrator queue, review and verification. | REQ-007, 014–015, 020–023, 053 |
| Discovery | Gym search, location preferences, basic filters, verified listing and plan details. | REQ-050–051, 053 |
| Membership | Request a plan, review, approve or reject, confirm full offline payment for paid plans, activate and enforce expiry. | REQ-056–059, 085 |
| Recruitment | Basic trainer profile, vacancy creation, applications, owner review and applicant status tracking. | REQ-016, 023, 063, 067 |
| Engineering | Input validation, backend authorization, isolation tests, automated tests, reproducible documentation and evidence. | [Journeys](user-journeys.md), [goals](../../GOALS.md) |

## Should have when the core passes

Manual attendance, offline member registration, workout and nutrition streaks, membership expiry automation, email notifications, basic trainer discovery, gym and trainer reviews, multi-branch management, basic workout templates and reviewed automatic nutrition target calculation.

## Could have if capacity remains

Real-time chat, training plan requests, gym announcements, gym and platform tickets, recipe creation, custom exercise submissions, basic financial records, gym comparison, trainer verification and QR attendance. QR is still a candidate.

## Outside this release

Comprehensive accounting and salaries, advanced staff permissions, independent coaching packages, the full moderated food library, barcode and nutrition-label scanning, advanced gamification, WhatsApp and SMS integrations, advanced analytics, monetization, online payments, AI, native mobile apps and wearable integrations. Preserve these in the [backlog](../../BACKLOG.md).

## Release decisions

- A gym is a tenant from the first release, even if the owner interface initially focuses on one gym. Multi-branch controls are a separate enhancement.
- Approval of a paid membership request is distinct from payment and activation. Access checks must consider expiry even when automated reminders are deferred.
- Personal tracking works without a gym. Calculated targets are the desired long-term default. Manual targets are the committed starting point.
- No separate fees for custom plans. Independent coaching packages are deferred.
- Complete the [six demo journeys](user-journeys.md) before allocating effort to conditional work. Discuss any scope changes with the owner.

## Local follow-up · 14 December 2026

[CR-002](../../BACKLOG.md#cr-002--public-guides-and-contact-inbox) adds public role guides and a platform contact inbox to the local synthetic build. It does not change the six baseline journeys. Release selection remains open. Website enquiries have no gym ticket, email delivery, live chat or moderation side effects.

## Private gym chat · 18 December 2026

[CR-003](../../BACKLOG.md#cr-003--private-gym-chat) records the [private chat plan](../chat-implementation-plan.md). Its first dependency is a confirmed staff invitation for the exact gym. Either participant can start a member–trainer conversation within that gym. Each gym has independent history and a 15-day read-only window after expiry. Chat remains conditional for competition release. The [local demo](../demo/README.md#private-chat-walkthrough) includes confirmed staff, private gym conversations and a separate owner–trainer inbox. The six frozen journeys are unchanged.
