# Requirements register

The numbers preserve the discovery conversation. Each row states a product expectation and the earliest relevant release priority. **Must** covers only the included part specified in the [approved MVP](mvp-scope.md). **Should** and **Could** are conditional. **Later** keeps work on the roadmap. **Open** means a choice is pending. Where a rule constrains a deferred feature, apply it whenever that feature ships.

The owner's answers are the source for product direction. Examples, badge names, exact form fields, provider choices and workflow states still need design review. The original register included one QR candidate and some overlapping requirements. See [open decisions](../../BACKLOG.md) for qualifications. Priority is independent of delivery status. The shell implements REQ-001 and REQ-002. Part 2 adds personal identity, restricted reviewer sign-in and test fixtures for tenant isolation. Part 3 adds conditional fitness onboarding, trainer profiles and switching (REQ-003–005, 009, 016, 028–029 and 063). Part 4 adds gym drafts, ownership, plan creation, fictional review evidence and publication of approved revisions (REQ-006–007, 014–015, 020–022, 053 and 056). Part 5 adds area and name search, a maximum plan price and an approved list with plan details (REQ-050, the list in REQ-051 and REQ-053). Part 6 adds membership requests, scoped decisions, full offline payment, activation, renewal after expiry and retained history (REQ-056–059 and 085). Part 7 adds the basic exercise library, quick logging and personal workout history for members and trainers (REQ-013, 030, 032 and the workout portions of 031, 034 and 036). Part 8 adds manual targets, basic food logging, day summaries, weight history and an interactive chart (REQ-036, 039–043 and 048). Part 9 adds verified-gym hiring, trainer eligibility, vacancy publishing, applications and decisions (REQ-022–023 and 067). See the [test record](../../evidence/04-test/README.md).

The owner approved priorities by module. The row-level mapping is a planning interpretation. Review it before estimating individual features, especially alternative verification, vacancy eligibility and concurrent memberships. The approved module scope takes precedence.

## Round 1 · Identity, training and ownership

| ID | Priority | Product requirement and scope notes |
| --- | --- | --- |
| REQ-001 | Must | Use neon green and black as the primary dark theme identity. |
| REQ-002 | Must | Offer complementary light and dark themes. |
| REQ-003 | Must | Adapt signup questions to the role, goals, workout setting and interest in joining a gym. Ask search distance when relevant. |
| REQ-004 | Must | Make onboarding preferences editable in the profile. |
| REQ-005 | Must | Allow member and trainer dashboards on one personal account. Preserve personal history when switching. |
| REQ-006 | Must | Represent a gym as a business workspace with its own operational data. |
| REQ-007 | Must | Verify a gym's existence before publishing it. |
| REQ-008 | Must | Allow personal fitness tracking without gym membership. |
| REQ-009 | Must | Ask whether the user trains at home, wants a gym or already attends one. Skip irrelevant gym questions. |
| REQ-010 | Later | Support trainers working for more than one gym without mixing client information. |
| REQ-011 | Later | Support independent personal coaching relationships. |
| REQ-012 | Should | Allow one owner to operate multiple independent gyms and branches. Isolate tenants from the first release. |
| REQ-013 | Must | Give trainers the same personal workout, nutrition and progress tools as members. |

## Round 2 · Workspaces and verification

| ID | Priority | Product requirement and scope notes |
| --- | --- | --- |
| REQ-014 | Must | Let an owner open a business workspace from a personal identity without a separate business login. |
| REQ-015 | Must | Keep a gym out of public listings until platform approval. |
| REQ-016 | Must | Permit a member to create a trainer profile without mandatory certification. |
| REQ-017 | Could | Show a distinct credential verification badge after review. Keep professional status and verification separate. |
| REQ-018 | Should | Separate branch plans, prices, staff, members, facilities, hours, reviews and finances. Enforce data boundaries from day one. |
| REQ-019 | Later | Consolidate authorized branches in an owner dashboard. Cross-branch analytics are deferred. |

## Round 3 · Administration and complaints

| ID | Priority | Product requirement and scope notes |
| --- | --- | --- |
| REQ-020 | Must | Offer an alternative gym verification route when business registration documents are unavailable. Evidence criteria remain open. |
| REQ-021 | Must | Let an unverified owner prepare their private workspace and plans. |
| REQ-022 | Must | Prevent an unverified gym from publishing or recruiting, including direct API attempts. |
| REQ-023 | Must | Let the hiring gym decide if unverified trainers may apply. Enforce the vacancy rule on the server. |
| REQ-024 | Could | Keep gym support and platform support separate. |
| REQ-025 | Could | Route complaints against owners directly to the platform. Never expose the confidential complaint to the subject through gym access. |
| REQ-026 | Later | An ordinary complaint alone must not restrict gym operations. |
| REQ-027 | Later | Reserve suspension for serious cases. Review the impact on the owner, branch, staff and active members. |

## Round 4 · Workouts and progress

| ID | Priority | Product requirement and scope notes |
| --- | --- | --- |
| REQ-028 | Must | Personalize fitness onboarding. Support goals, experience, setting, equipment and preferences progressively. Keep sensitive fields optional. |
| REQ-029 | Must | Allow multiple fitness goals with one primary goal. |
| REQ-030 | Must | Record individual workout sets with relevant repetitions and load or duration. Advanced set types follow later. |
| REQ-031 | Later | Add rest timers, personal records and previous exercise performance. Basic workout history is in scope. |
| REQ-032 | Must | Provide a basic exercise library. Rich demonstrations, alternatives, filters and instructions follow later. |
| REQ-033 | Could | Keep custom exercises private unless the user submits them and moderation approves publication. |
| REQ-034 | Should | Support quick workouts, personal templates, delivered trainer plans and platform templates. Start with quick logging, then basic templates. |
| REQ-035 | Later | Schedule, reschedule, replace and duplicate workouts without changing completed history. |
| REQ-036 | Must | Provide basic weight and workout history with a progress visualization. Parts 7–8 include workout history and a weight chart with a table. Extend to measurements, private photos, strength, cardio, hydration, sleep, activity and body composition later. |
| REQ-037 | Later | Let each user select visible progress metrics. |
| REQ-038 | Should | Reward consistency with streaks. Keep achievements, challenges and other gamification on the future roadmap. |

## Round 5 · Nutrition

| ID | Priority | Product requirement and scope notes |
| --- | --- | --- |
| REQ-039 | Should | Make estimated targets the eventual default with reviewed methods and safeguards. Start the MVP with manual targets. |
| REQ-040 | Must | Offer manual targets and eventually import an accepted trainer plan. Only manual entry is committed for the MVP. |
| REQ-041 | Must | Support India-first food data, international foods and branded products. Part 8 starts with 11 traceable USDA foods including staple ingredients used in Indian meals. |
| REQ-042 | Must | Store quantities and units explicitly. Support mass, volume and servings. Require food-specific data for mass–volume and serving conversions. |
| REQ-043 | Must | Preserve the source and category of food data. Add public verification and community tags alongside moderation. |
| REQ-044 | Later | Support barcode and label scanning. Review extracted data before use. Scanning alone never verifies a food. |
| REQ-045 | Later | Allow private custom foods and opt-in, duplicate-checked, moderated publication. |
| REQ-046 | Could | Build recipes from library foods. Add missing ingredients first. Calculate servings from known quantities and yield. |
| REQ-047 | Could | Support recipe copies, favourites, sharing, plan inclusion, reusable meals and copying prior meals in phases. |
| REQ-048 | Must | Record meals and daily summaries. Part 8 groups these by India date. Defer full reporting, customizable meals and optional reminders. |
| REQ-049 | Should | Keep nutrition milestone streaks separate from workout streaks. Agree target ranges and rest-day rules before implementation. |

## Round 6 · Discovery, payments and reputation

| ID | Priority | Product requirement and scope notes |
| --- | --- | --- |
| REQ-050 | Must | Discover gyms by location and filters. Start with basic area and distance preferences. Expand price, facilities, rating, access and schedule filters later. |
| REQ-051 | Could | Offer maps, list view, favourites, recent searches and comparison. Start with a list. Label any future sponsored results. |
| REQ-052 | Should | Support independent trainer discovery for prospective clients. |
| REQ-053 | Must | Publish verified gym details and plans. Expand to amenities, media, trainers, peak hours, reviews, policies and contact options. |
| REQ-054 | Later | Support gym promotions, videos, temporary discounts, holiday announcements and capacity information. |
| REQ-055 | Later | Support visit requests, trial offers, class timetables and separately displayed personal training packages. |
| REQ-056 | Must | Support membership plans spanning three-day trials to annual durations. Finalize custom durations and date boundaries in planning. |
| REQ-057 | Must | Activate a paid membership only after approval and confirmation of the full agreed offline payment. |
| REQ-058 | Must | Reject partial payments and instalments. Keep a historical record of amount due and amount received. |
| REQ-059 | Must | Allow simultaneous memberships at independent gyms. Scope status to the correct membership. |
| REQ-060 | Should | Let an owner sell plans valid at explicitly selected branches. Never infer access from common ownership alone. |
| REQ-061 | Should | Separate gym branch ratings from trainer ratings. Verify relevant relationships before allowing reviews. |
| REQ-062 | Should | Associate professional reputation with the trainer across gym changes so members and employers can discover them. |

## Round 7 · Professional profiles, recruitment and coaching

| ID | Priority | Product requirement and scope notes |
| --- | --- | --- |
| REQ-063 | Must | Create a basic trainer profile. Extend qualifications, experience, specializations, portfolio, languages, availability, work preferences and private salary settings later. |
| REQ-064 | Later | Offer a downloadable résumé and shareable professional profile. |
| REQ-065 | Later | Allow separate Open to Work and Accepting Clients badges. |
| REQ-066 | Later | Require explicit client consent for each published transformation and a way to withdraw it. |
| REQ-067 | Must | Support vacancy creation, applications, owner review and applicant status. Extend to interviews, offers, acceptance, onboarding and closure later. |
| REQ-068 | Later | Allow direct invitations, interview scheduling and meeting links. |
| REQ-069 | Later | Save and recommend vacancies, allow withdrawal and notify applicants of changes. |
| REQ-070 | Later | Support in-person, remote, gym-based and home coaching services. |
| REQ-071 | Later | Let trainers configure packages, session counts, duration, pricing and capacity. Custom plans themselves carry no separate fee. |
| REQ-072 | Later | Record offline payment for independent coaching packages. |
| REQ-073 | Later | Allow a member to work with multiple personal trainers concurrently. |
| REQ-074 | Later | Require separate, revocable grants per trainer and data category. Deny by default even in the MVP. |
| REQ-075 | Later | Manage invitations, assignments, shifts, attendance, salaries and staff permissions per gym. Trainers can never remove members. |
| REQ-076 | Later | Support manager, receptionist, accountant and head trainer roles as gym-scoped capabilities. |

## Round 8 · Communication and plan access

| ID | Priority | Product requirement and scope notes |
| --- | --- | --- |
| REQ-077 | Could | Allow an active member and any current trainer at the same gym to start a chat in either direction. |
| REQ-078 | Could | Require no personal assignment for ordinary same-gym chat. This grants no health access. |
| REQ-079 | Could | Restrict real-time messaging by relationship. Keep ordinary member-to-owner messages out of chat. |
| REQ-080 | Could | Maintain a separate gym announcement channel controlled by the owner. |
| REQ-081 | Could | Show authorized announcements to all current members and trainers of that gym. |
| REQ-082 | Later | Prohibit separate fees for customized workout or diet plans. Distinguish paid coaching services. |
| REQ-083 | Could | At membership expiry, disable sending and new conversations at that gym. Keep existing chat read-only for 15 days while the trainer remains authorized. See REQ-115 for renewal and rejoining. |
| REQ-084 | Could | Limit grace access to trainer chat and tickets. Do not restore other gym services. |
| REQ-085 | Must | End membership-dependent access at expiry even if reminders or scheduled jobs fail. Personal tracking continues. |

## Round 9 · Operations, attendance and reporting

| ID | Priority | Product requirement and scope notes |
| --- | --- | --- |
| REQ-086 | Should | Allow authorized staff to record manual attendance after checking membership validity and branch access. |
| REQ-087 | Open | Candidate only. Evaluate QR check-in after manual attendance. The owner allowed either approach initially. |
| REQ-088 | Should | Allow owners to register offline customers without creating personal login accounts for them. |
| REQ-089 | Should | Manage offline members' plans, payments, renewals and attendance without requiring personal signup. |
| REQ-090 | Should | Support secure claims of offline records and preserve their history. A phone match alone is insufficient. |
| REQ-091 | Should | Notify eligible offline members about upcoming expiry and expiration. Begin with email where available and permitted. |
| REQ-092 | Could | Record basic income and expenses. Extend to multiple income sources and expense categories later. |
| REQ-093 | Later | Track recurring expenses, salaries and expense receipts. |
| REQ-094 | Later | Provide accurate branch and consolidated reports. Distinguish recorded cash flow from accounting profit. |
| REQ-095 | Later | Export authorized financial reports in PDF and Excel formats. |
| REQ-096 | Later | Analyze membership, attendance and trainer activity with defined population and date windows. |
| REQ-097 | Later | Surface growth, renewals, outstanding actions, utilization and recorded income trends. |
| REQ-098 | Later | Switch between an individual branch and consolidated business results. Related to REQ-019. |

## Final clarifications · Membership policies

| ID | Priority | Product requirement and scope notes |
| --- | --- | --- |
| REQ-099 | Later | Allow owner-configured freezes and extensions with reasons and audit history. |
| REQ-100 | Later | Support advance renewal and future activation without losing unused paid time. |
| REQ-101 | Later | Record refunds under owner policy. Disable person-to-person transfers by default, require approval for branch transfers and collect the full difference for upgrades. |
| REQ-102 | Later | Support promotions, referral discounts and owner-approved complimentary memberships. |
| REQ-103 | Could | Use 15 days for the post-expiry communication window in REQ-083 and REQ-084. This overrides the earlier seven-day proposal. |
| REQ-104 | Should | Respect preferences for WhatsApp, SMS and email. Prioritize email and in-app notifications. Defer paid integrations. |
| REQ-105 | Later | Let members permanently retain accepted personal copies of plans after expiry. Keep those copies independent of trainer originals. |
| REQ-106 | Should | Support member and trainer check-in and check-out. Begin with manual member attendance. Staff attendance follows later. |
| REQ-107 | Later | Manage staff shifts, leave, lateness and absences. |
| REQ-108 | Later | Calculate peak periods and occupancy from reliable attendance data. Do not imply live counts from incomplete check-outs. |

## Public site follow-up · 14 December 2026

| ID | Priority | Product requirement and scope notes |
| --- | --- | --- |
| REQ-109 | Local follow-up | Explain the shared product and link to dedicated member, trainer and gym owner guides. Keep the signed-out header to the brand, Get started, Sign in and theme control. Keep Browse gyms in the hero. |
| REQ-110 | Local follow-up | Accept categorized messages on all four pages. Let provisioned platform administrators review and resolve them privately. Keep gym operations and permissions unchanged.

## Dashboard follow-up · 15 December 2026

| ID | Priority | Product requirement and scope notes |
| --- | --- | --- |
| REQ-111 | Local follow-up | Give every role more room with collapsible desktop navigation, themed independent scrolling and a mobile drawer. Use brief transitions and respect reduced motion. Preserve keyboard access, both themes, account permissions and branch selection. |
| REQ-112 | Local follow-up | Surface current personal activity, trainer opportunities, selected gym tasks and private review decisions in the corresponding workspaces. Keep new users on setup, with direct access to the existing tools. |

## Chat decisions · 18 December 2026

The owner clarified [IP-02](../chat-implementation-plan.md) after the first draft. The [local synthetic demo](../demo/README.md#private-chat-walkthrough) implements these rules. The competition release selection remains open.

| ID | Priority | Product requirement and scope notes |
| --- | --- | --- |
| REQ-113 | Could | For gym chat, the owner invites a trainer with an accepted application and the trainer confirms. Only then may the trainer appear as current staff at that gym. |
| REQ-114 | Could | Give each member–trainer pair one private conversation per gym profile. Either participant can initiate it. The same two people at a different gym have a separate history and separate unread counts. |
| REQ-115 | Could | Renewal before the [15-day cutoff](../chat-implementation-plan.md#expiry-timeline) keeps the same gym conversation and history. Without renewal, history disappears at the cutoff. A later return is a new membership at that gym. Reopen the same conversation empty and never restore its old messages. |
