# Roles and authorization boundaries

This is a planning matrix. Each positive permission is scoped to the authenticated actor and resource. Omitted private permissions are denied by default. Feature availability follows the [approved MVP](mvp-scope.md).

| Resource or action | Member | Trainer | Owner | Platform administrator |
| --- | --- | --- | --- | --- |
| Personal profile and fitness logs | Own | Own through same identity | Own personal context only | No general access |
| Public listings | Browse verified gyms | Browse verified gyms | Edit owned drafts and submit | Review, verify or reject |
| Business workspace | No internal access | Only current, delegated gym duties | Owned gyms and branches | Assigned oversight only |
| Membership | Request, view own status | Add or assist if delegated. Never remove | Review and manage within owned gym | Relevant case only |
| Payment | View own records | Only explicitly authorized tasks | Confirm and record for owned gym | No general financial access |
| Vacancy and application | Switch to trainer to apply | Apply and view own applications | Manage verified gym's vacancies and applicants | Report oversight only |
| Gym staff invitation | No access | Confirm or decline own invitation | Invite accepted applicant at own gym | No ordinary access |
| Credentials | View public status | Supply own evidence | View permitted job information | Authorized reviewer only |
| Ordinary chat | Start or reply to current same-gym trainers or eligible independent coach | Start or reply to active same-gym members, eligible clients and associated owners | Associated trainers | No general access |
| Website contact | Submit only | Submit only | Submit only | Read and resolve website enquiries |
| Ticket | Gym matter or confidential platform complaint | Authorized support channel | Respond to own gym tickets | Platform cases only |
| Announcement | Read for active gym | Read for active gym | Publish to owned gym | No ordinary role |
| Plans and coaching | Request, accept and keep own copy | Deliver under eligible relationship | No general client access | No general access |
| Trainee data | Grant or revoke by trainer and category | Only with valid relationship and grant | No general access | No general access |

## Checks to design and test

1. Resolve the actor from authenticated state. Workspace selection and IDs supplied by the client are inputs to validate. Never derive authority from a visible tab or role selector.
2. Derive the resource's gym and branch, then require current ownership, delegation or relationship for that operation. A trainer employed at two gyms cannot mix members between them. Membership at another branch needs a matching plan grant.
3. Keep public search fields separate from private evidence, records and messages. Restrict administrator provisioning. Do not allow an applicant to grant themselves a review role or verify their own listing.
4. On expiry, stop gym services and messaging immediately. Existing chat becomes read-only for 15 days. Renewal before the [cutoff](../chat-implementation-plan.md#expiry-timeline) preserves history. Otherwise the history disappears and rejoining as a new member opens the same conversation empty. Personal logs, saved plan copies and other gyms are unaffected. Ticket grace remains separate. Later access to unresolved gym tickets needs a decision.
5. On staff departure or revoked consent, end access based on that relationship. Preserve legitimate independent relationships. Chat eligibility never grants trainee data access.
6. Route an owner complaint directly to platform support. Do not let an owner read the confidential complaint through a gym dashboard. Investigate proportionately before taking action.
7. Verify the selected gym on every request and event. Show one private conversation per eligible pair **within each gym**. Keep messages, unread counts, read positions, staff invitations and ownership separate across gyms. See the [chat plan](../chat-implementation-plan.md).

The owner is the intended initial platform administrator. Account provisioning and administrative separation require design review. Manager, receptionist, accountant and head trainer are future gym roles. Specialized platform roles remain proposals.
