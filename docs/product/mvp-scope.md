# Competition release scope

**Approved by the product owner on 12 December 2026.** This is a scope decision. Technical design, detailed acceptance criteria, estimates and implementation still need review. This page governs release priority where a [product requirement](requirements.md) spans multiple phases.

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
