# Synthetic competition demo

**Owner decision · 13 December 2026** — Use fictional people and businesses throughout the competition release. The local server imports the 15 [roster](roster.json) identities on startup. Open a workspace card, select the email and use the matching password in the Git-ignored `private/demo-logins.csv`. Profiles, gym setup, reviews and discovery work locally. The disposable demo also imports seven memberships and supports offline payment records. Two vacancies, four applications, two confirmed staff records and four sample conversations are imported with the gyms.

## Who to sign in as

Each account uses its ID followed by `@easyfit.test`. For example, the first owner signs in as `owner1@easyfit.test`. A role names the starting view. The API must still resolve the person's actual permissions and relationships.

| Login IDs | Starting scenario |
| --- | --- |
| admin1, admin2 | Two reviewers with separate audit identities. Both can access the gym queue. Personal fitness logs stay private. |
| owner1 | Manages verified gym A. Use the Memberships tab to approve requests and confirm full payment. |
| owner2 | Manages verified gym B and pending gym C. Use B to test isolation from A. |
| owner3 | Manages draft gym D. Can submit it for review. |
| trainer1, trainer2 | Trainer1 works at both A and B and holds a personal membership at B. Trainer2 can apply for work at B. |
| trainer3, trainer4 | Existing applicants at A and B. Each can see their own application status. |
| member1 | Home exerciser with no gym. Can request membership or add a trainer profile. |
| member2, member3 | Requested membership and approved membership awaiting full payment at A. |
| member4 | Simultaneous active memberships at A and B. |
| member5, member6 | Expired five and twenty days ago. Both lose gym services immediately. Only member5 is within the read-only chat window. |

## Dashboard walkthrough

Start with `npm run dev:demo` and open the printed Local URL. Use **Close sidebar** in the desktop toolbar to expand the current view. **Open sidebar** restores navigation. The preference survives reloads. Below 1024px, **Menu** opens the same links and **Escape** closes them.

| Try this account | What to check |
| --- | --- |
| member1 | Open **Dashboard** to view the saved goal and today’s nutrition. Choose **Log workout**, **Add food** or **Log weight** to go straight to an editor. Open **Profile** for all preferences. Accounts without a saved fitness profile start with setup. |
| trainer3 | Inspect **Application updates**, open **My applications** and reload. Switch to **Member** to access personal data without another sign-in. |
| owner2 | Change **Active gym** between Summit Loop and Cedar Steps. Check different plans and whether the listing is public. Open **Hiring** and switch again to verify branch selection. |
| admin1 | Use the private sign-in or the general login. Check **Pending**, **Approved** and **Rejected**, then open **Contact inbox** for website messages. |

## Private chat walkthrough

Start the local demo and use separate browser profiles or one normal and one private window. Two ordinary tabs share one identity. Choose **Chat** in each workspace.

1. Sign in as **member4** and **trainer1**. In Lime Yard, open the conversation between Rohan Mehta and Ravi Pal. Send a message from either window and watch it arrive in the other. Use Send or press Enter to send. Shift+Enter adds a line. In the Trainer workspace, filter the list with Members or Owners. Scroll up to load older messages. On a phone, use **Back to inbox** to change people.
2. Choose **Summit Loop** in both windows. The same pair has a different history and unread count. Switch back to Lime Yard to continue the first chat. A trainer uses the Member workspace for a personal membership.
3. Sign in as **owner1** and open **Chat** at Lime Yard. Choose Ravi Pal to start a staff conversation. The owner cannot see the exchange between Rohan and Ravi.
4. For a new hire, use **owner1 → Hiring → Tej Kumar → Accept** and then **Invite to staff**. Confirm each step. Open **trainer3 → My applications → Join staff** and confirm. Chat becomes available to Tej, the owner and eligible members at Lime Yard. End employment from Hiring and check that the open conversation disappears from the trainer’s screen.
5. **member5** can read past messages at Lime Yard. Neither participant can send until renewal activates. **member6** is past the 15-day cutoff at Summit Loop. Rejoining there starts with an empty conversation. **member1** has no gym and sees a link to find one.

These are fictional examples. The demo resets on server restart. See the [expiry timeline](../chat-implementation-plan.md#expiry-timeline) and [automated boundary tests](../../apps/api/tests/chat.test.ts).

## Available profile demo

Start with member1 to edit saved home preferences or member2 for first-time setup. Add a trainer profile, then select Member to see the same fitness preferences. Trainer1 and trainer3 start verified. Trainer2 and trainer4 start unverified. These fictional flags are read-only. Choosing a gym preference or interest in coaching does not create any membership or employment record.

## Available verification demo

The four gyms start with 30-day plans. Lime Yard (₹1,200) and Summit Loop (₹1,500) are verified. Cedar Steps (₹1,100) awaits review. Riverline Studio (₹1,300) is a private draft. Use owner2 to compare Summit Loop and Cedar Steps. Submit Riverline Studio as owner3 with a fictional DEMO- reference or private site-check notes. Open the review as admin1 in a separate browser session. Reject with feedback and resubmit, or approve and open the public listing from the refreshed owner screen. Subsequent draft edits keep the approved version online.

In a signed-out window, open [the directory](http://127.0.0.1:5173/gyms?name=riverline) before submitting Riverline. Search again while the review is pending and after approval. Only the last search should show the gym and its ₹1,300 plan. Choose **Clear filters** to see all published gyms.

## Nutrition and weight check

Use fictional entries only. Open **My nutrition** as trainer2, enter targets and log a serving each of cooked rice and boiled lentils on the same day. Expect 435.08 kcal. Record two different dates under **Weight history**. Switch to Member and reopen each screen. Check a different account in a separate browser for empty history. [Details and sources](../foundation-walkthrough.md#check-part-8-in-a-browser)

## Workout check

Use trainer2 to log a timed exercise and a repetition exercise without a membership. Switch to Member and reopen **My workouts**. The same sets appear. Use a separate browser session for member1 to verify isolation. The demo does not seed personal activity and resets logged workouts on restart.

## Hiring check

Use owner1 to review Tej Kumar (trainer3) at Lime Yard. Strength Coach requires verification. Trainer1 is verified and already on the team. Trainer2 can apply to Floor Trainer at Summit Loop, where owner2 can also see Anya Roy (trainer4) shortlisted. Open the Hiring tab and switch to Cedar Steps to check the pending gym has no hiring tools. Refresh after changing roles in another session. See the [hiring guide](../foundation-walkthrough.md#check-part-9-in-a-browser).

## Connected rehearsal

Run `npm run test:e2e -- tests/e2e/journeys.spec.ts` with Chrome installed and ports 3017 and 39178 free. The test creates a new member, an independent new owner and Willow Lane Fitness. It uses admin2 and owner1 in separate browser contexts. Its records belong to the disposable test server. Use the [rehearsal guide](../foundation-walkthrough.md#check-part-10-in-a-browser) for checkpoints and the shortcuts below to explore the seeded accounts.

## Demo walkthrough

1. **Verification** — Check that search shows only A and B. Submit D as owner3, approve as admin1 and check that D appears. Use an independent fresh submission for the second reviewer. Reject conflicting second decisions.
2. **Membership** — As owner1, approve member2. Confirm the full ₹1,200 offline payment for member3. Sign in as member3 to check activation. Repeating confirmation must preserve the original dates. Try accessing this record as owner2 and expect denial.
3. **Personal fitness** — Log a workout as member1 and complete trainer onboarding using the same identity. Check that the workout survives switching dashboards. Use trainer1 to demonstrate a professional with a personal gym membership.
4. **Recruitment** — Trainer2 can apply to B and is ineligible for A. Trainer1 already works at A. Owner1 can review the application at A and cannot read applications at B. The verification flags represent fictional demo conditions.

Run the full [six acceptance journeys](../product/user-journeys.md) with fresh synthetic registrations alongside these shortcuts. For the linked registration journey use a new fictional gym and fresh member so earlier walkthroughs cannot pre-complete its steps.

## Provisioning and reset

Run `npm run dev:demo` from the repository root to override an external URI for this process without changing the private file. The demo provisions a fresh, process-owned replica with accounts, gyms, memberships, vacancies and applications. Starting with an external URI bypasses all imports. Production mode refuses the disposable demo. A missing login sheet is generated once with owner-only file permissions. A malformed existing sheet stops provisioning without overwriting it. Browser tests use independent sheets in `private/browser-tests/` and `private/browser-tests/chat/`. API tests use a temporary directory. Neither belongs in Git.

At this stage, stop the demo and restart it to reset registrations, profile edits, gym changes, reviews, membership edits, payments, workouts, meals, targets, weights, hiring data and sessions. The private sheet survives.

## Provisioning contract

- Use a dedicated demo database and explicit operator action. Reject production or unknown targets. Test runs use their own isolated database. Keep signups synthetic, display a demo notice and suppress outbound messaging.
- Prepare unique random passwords per installation. The local operator file is `private/demo-logins.csv`, excluded from Git. Keep passwords out of public data, logs, screenshots and evidence. Independent installations generate their own copy. Only the isolated demo provisioner can grant the two reviewer identities.
- Import using stable demo identifiers and the approved authentication hash path. Link gym ownership from the gyms table and trainer profiles from trainer identities. Treat a trainer's personal membership as a member entitlement. Keep role and verification fields out of public signup input.
- On first import capture one reference instant. Derive starts from `startDay` offsets and exclusive ends from plan duration. Prices are synthetic integer paise. Preserve payment and expiry history. Re-running setup should preserve dates, passwords, approvals and user edits. An explicit reset should affect only the selected disposable demo database, invalidate its old sessions and rebuild relative dates.
- Verify every login through the regular form and check that owners cannot cross tenants, administrators cannot browse logs, pending gyms stay private and expired members retain personal history. Include a second import and a clean reset in the test plan.

## Try the website inbox

1. Open the homepage or one of the three **Explore features** links. Scroll to **Contact us**. Enter fictional details with a .test email, choose a category and send a message. No sign-in is required.
2. Sign in through the existing reviewer entry at `/workspaces/admin`. Open **Platform support → Contact inbox** and select the category. Expand the subject to see the sender, source page and message.
3. Choose **Mark resolved** and filter by **Resolved** to verify the saved record. Use **Refresh inbox** for new submissions. No email is sent. Restarting the disposable server clears these messages. If the endpoint returns 404, make sure the API was restarted after updating the source.
