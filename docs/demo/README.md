# Synthetic competition demo

**Owner decision · 13 December 2026** — Use fictional people and businesses throughout the competition release. The [roster](roster.json) is prepared input for future database setup. Sign-in will be available after the identity module and demo seeding are implemented.

## Who to sign in as

Each account uses its ID followed by `@easyfit.test`. For example, the first owner signs in as `owner1@easyfit.test`. A role names the starting view. The API must still resolve the person's actual permissions and relationships.

| Login IDs | Starting scenario |
| --- | --- |
| admin1, admin2 | Two reviewers with separate audit identities. Both can access the gym queue. Personal fitness logs stay private. |
| owner1 | Manages verified gym A. Can review requests and confirm full payment. |
| owner2 | Manages verified gym B and pending gym C. Use B to test isolation from A. |
| owner3 | Manages draft gym D. Can submit it for review. |
| trainer1, trainer2 | Verified and unverified applicants respectively. Trainer1 also has a personal membership at B. |
| trainer3, trainer4 | Existing applicants at A and B. Each can see their own application status. |
| member1 | Home exerciser with no gym. Can request membership or add a trainer profile. |
| member2, member3 | Requested membership and approved membership awaiting full payment at A. |
| member4 | Simultaneous active memberships at A and B. |
| member5, member6 | Expired five and twenty days ago. Both lose gym services immediately. Only member5 is within the future chat and ticket window. |

## Demo walkthrough

1. **Verification** — Check that search shows only A and B. Submit D as owner3, approve as admin1 and check that D appears. Use an independent fresh submission for the second reviewer. Reject conflicting second decisions.
2. **Membership** — As owner1, approve member2. Confirm the full ₹1,200 offline payment for member3. Sign in as member3 to check activation. Repeating confirmation must preserve the original dates. Try accessing this record as owner2 and expect denial.
3. **Personal fitness** — Log a workout as member1 and complete trainer onboarding using the same identity. Check that the workout survives switching dashboards. Use trainer1 to demonstrate a professional with a personal gym membership.
4. **Recruitment** — Trainer2 can apply to B and is ineligible for A. Trainer1 can apply to A. Owner1 can review the application at A and cannot read applications at B. The verification flags represent fictional demo conditions.

Run the full [six acceptance journeys](../product/user-journeys.md) with fresh synthetic registrations alongside these shortcuts. For the linked registration journey use a new fictional gym and fresh member so earlier walkthroughs cannot pre-complete its steps.

## Provisioning contract for implementation

- Use a dedicated demo database and explicit operator action. Reject production or unknown targets. Test runs use their own isolated database. Keep signups synthetic, display a demo notice and suppress outbound messaging.
- Prepare unique random passwords per installation. The local operator file is `private/demo-logins.csv`, excluded from Git. Keep passwords out of public data, logs, screenshots and evidence. Independent installations generate their own copy. Only the isolated demo provisioner can grant the two reviewer identities.
- Import using stable demo identifiers and the approved authentication hash path. Link gym ownership from the gyms table and trainer profiles from trainer identities. Treat a trainer's personal membership as a member entitlement. Keep role and verification fields out of public signup input.
- On first import capture one reference instant. Derive starts from `startDay` offsets and exclusive ends from plan duration. Prices are synthetic integer paise. Preserve payment and expiry history. Re-running setup should preserve dates, passwords, approvals and user edits. An explicit reset should affect only the selected disposable demo database, invalidate its old sessions and rebuild relative dates.
- Verify every login through the regular form and check that owners cannot cross tenants, administrators cannot browse logs, pending gyms stay private and expired members retain personal history. Include a second import and a clean reset in the test plan.
