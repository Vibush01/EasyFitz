# IP-02 · Private gym chat

**19 December 2026 · All nine parts implemented in the local synthetic demo**

[Dashboard baseline](landing-dashboard-plan.md) `77d2ed7` · [CR-003](../BACKLOG.md#cr-003--private-gym-chat) · [Resume here](../PLANS.md)

**First useful outcome** — Rohan and his trainer can each start a conversation at Lime Yard without an assignment. They see replies without refreshing. At Summit Loop, the same two people have a separate conversation. If Lime Yard expires, its chat becomes read-only while Summit Loop keeps working.

This plan follows [Round 8](product/requirements.md#round-8--communication-and-plan-access), REQ-103, the [owner's chat decisions](product/requirements.md#chat-decisions--18-december-2026), the [role matrix](product/user-roles.md) and the [membership and recruitment plan](implementation-plan.md). Chat is a follow-up to the [frozen six journeys](product/mvp-scope.md#stage-3-freeze). Competition inclusion is still open. Use fictional accounts and the existing free local stack throughout.

## 1. Who can talk

| Relationship | Allowed behavior | Boundary |
| --- | --- | --- |
| Active member and current trainer at the same gym | **Either person can start** a private conversation. An active trial qualifies. | No assignment required. No access to fitness records, plans, diet, progress or member management. |
| Expired member and current trainer at that gym | Both can read existing messages for 15 days. Neither can start a chat or send. Show the cutoff in India time. | Without renewal, history disappears at the cutoff. Other gyms, personal tracking and ticket rules stay independent. |
| Owner and current trainer at that gym | Separate one-to-one work conversation based on the specific owner grant and staff relationship. | The owner cannot browse member conversations. A second gym under that owner has its own inbox. |
| Member and owner, two members, two trainers, applicants, unrelated users or platform reviewers | No ordinary chat through these relationships. No self-messaging, including across personal workspaces. | Gym issues go to gym tickets. Complaints about an owner belong with private platform support. Admin receives no general chat access. |

One personal account can use both Member and Trainer. The selected workspace determines which side of a conversation it can use. The server checks the actual role and relationship every time. A trainer with a personal membership uses **Member** to ask another trainer a question.

**Separate work** — Owner announcements are broadcasts for active members and staff. Tickets, platform complaints and the existing website contact inbox have their own audiences. Independent coach–client messaging needs a valid coaching relationship first. Leave those flows, group chat, attachments, calls, typing indicators, online status and external notifications out of this build. Before real-user access, decide blocking, reporting, moderation, retention and deletion.

### Confirmed decisions

- Either an active member or any current same-gym trainer can send the first message.
- The owner invites an accepted applicant and the trainer confirms. The trainer becomes discoverable for that gym only after confirmation.
- Keep **one conversation per member–trainer pair per gym profile**. Each gym has its own history, unread counts and access dates, even under a common owner. Only the two participants can see their conversation.
- Renew within 15 days to continue the conversation with history intact. After that window, rejoin that gym as a new member. The same conversation opens empty and old messages never return.

### Expiry timeline

Apply this timeline independently to each gym while the trainer remains employed there. The 15-day window starts at the exact expiry instant.

| Membership state | Either participant | Member's gym access |
| --- | --- | --- |
| Active | Start, read and send. | Normal membership benefits. |
| From expiry until just before the 15-day cutoff | Read the existing conversation only. Disable new contact, sending and retries. | Existing ticket grace continues. Other gym services end at expiry under REQ-084–085. |
| Renewal activates before the cutoff | Continue in the same conversation with prior messages and read positions intact. | Restore normal benefits from the new activation time. |
| At the cutoff without renewal | Remove access to messages, previews, unread badges and live updates. | Close membership at this gym. Any subsequent activation is a new join. |
| Rejoin at or after the cutoff | Reuse the same conversation with an empty history and zero unread messages. Only new messages are visible. | Start as a new member at this gym under the existing personal account. |

**Example** — A Lime Yard membership expires at 6 pm IST on 18 December 2026. Chat becomes read-only immediately. Renewal on 28 December keeps the history. If membership stays expired until 6 pm IST on 2 January 2027, history disappears. Rejoining even at that exact time opens the same chat empty. No event at Lime Yard changes Summit Loop.

**Implementation choice** — Use the [membership activation time](../apps/api/src/modules/memberships/routes.ts) to decide whether renewal was in time. A request awaiting payment does not extend grace. Preserve previous membership and payment records, the one-trial-per-person-per-gym rule, personal fitness data and saved plan copies. Apply the history reset to both participants. Enforce permanent loss of access to earlier messages in the app. Physical deletion and retention policy remain separate decisions.

## 2. Delivery sequence

Build and review one row at a time. Each estimate includes focused checks. Stop at the first failed check and keep the last passing part usable.

| Part | Deliverable | Review checkpoint | Hours | Status |
| --- | --- | --- | ---: | --- |
| IP-02.1 | Establish gym staff membership through Hiring and My applications | Accepting alone gives no new permissions. Invite, confirm and end work at one gym without changing another. | 3–4 | Implemented |
| IP-02.2 | Add contact discovery and shared permission checks for both roles | Member and trainer can each find the other. Exclude pending memberships, unrelated branches and self. | 2–3 | Implemented |
| IP-02.3 | Store one thread per pair per gym and add paginated API reads and replies | Simultaneous first sends in one gym produce one thread with both messages. The same pair at another gym gets a separate thread. | 3–4 | Implemented |
| IP-02.4 | Connect the member and trainer dashboards | Start from either side, refresh, switch gym profiles and verify distinct histories for the same person on desktop and mobile. | 3–4 | Implemented |
| IP-02.5 | Add live delivery, reconnect and session revocation | Two browser sessions exchange messages without refresh. Recover missed messages once. Revoke a logged-in trainer mid-chat. | 3–4 | Implemented |
| IP-02.6 | Add unread counts and finish responsive, accessible states | Counts agree across tabs. New messages preserve scroll position while reading older history. | 2–3 | Implemented |
| IP-02.7 | Add the separate owner–trainer inbox | Owner can contact current staff only. A copied member thread URL reveals nothing. | 2–3 | Implemented |
| IP-02.8 | Exercise expiry, renewal, rejoining and staff departure across all views | A live page becomes read-only at expiry and clears at the cutoff. An early renewal keeps history. A late rejoin starts empty. | 2–3 | Implemented |
| IP-02.9 | Run full regression, document the demo and collect evidence | All six original journeys and new chat scenarios pass. Record results and any remaining limitations. | 3–4 | Implemented |

**Estimate** — 23–32 hours, about 6–11 working days at 3–4 hours per day. Re-estimate after 2.1 and 2.5. Aim to finish by 1 January 2027 and protect 2–9 January for testing, revisions and release preparation. If time tightens, defer 2.7 first and keep the permission, live delivery and regression checks. Keep the reviewed baseline available if the chat checks fail.

### IP-02.1 staff workflow

The [recruitment model](../apps/api/src/modules/recruitment/models.ts) records an application decision. It has no employment start or end. The [identity checks](../apps/api/src/modules/identity/access.ts) use active `Grant` records and `user.gymIds` for **owner** access. Reusing those for trainers would let staff perform owner operations.

1. Add a separate `GymTrainer` record with gym ID, trainer profile ID, source application, inviter, state and timestamps. Resolve the profile's `userId` on the server. Allow only one invited or active record per gym and trainer. A later hire gets a new record.
2. Verify the current owner, published gym, accepted application, matching vacancy and trainer before inviting. Only the intended trainer may confirm or decline. Allow the owner to cancel a pending invitation. Make state changes conditional so duplicate clicks and old invitations cannot reactivate ended access.
3. Show the actions inline under **Owner → Hiring** and **Trainer → My applications**. Separate the application decision from staff status. Ending work requires confirmation, revokes that tenure immediately and preserves the application history.
4. In an isolated demo, use `owner1` and `trainer3` at Lime Yard. Test accepted → invited → active → ended. Try another owner and another trainer at every step. Verify the trainer never gains the Owner workspace through this flow. Check that personal logging, job applications and a second gym still work.

The Chat sidebar entry uses the confirmed staff records from this workflow.

## 3. How the server decides access

Use one policy for contact discovery, thread creation, list, history, send, unread, read state, stream subscription and event delivery. Give it the authenticated actor, requested workspace, exact gym, action, optional thread and the server clock. Derive counterpart identities and relationship IDs from stored records. Never trust a client-supplied sender, role claim or room name.

1. Verify the live session, enabled accounts, allowed workspace and both participants. Match the conversation's stored gym to the requested gym, membership and trainer's confirmed employment. Reject mismatches even when both people also belong to another gym. For work chat, require the specific active owner grant and staff tenure at that gym.
2. For personal chat, reuse [hasAccess](../apps/api/src/modules/memberships/model.ts) for the interval `startsAt <= now < endsAt`. Require a confirmed current trainer at that gym. For grace, require an existing conversation and a trainer tenure that overlapped the valid membership and is still current. Use the original dates even if an expired term is still marked active. Never grant access from a requested, unpaid, rejected or future term.
3. Use the latest activated term for that member and gym. An active term permits reading and sending. At `endsAt`, block new conversations, sends and retries on both sides. Keep history read-only while `endsAt <= now < cutoff`, where `cutoff = endsAt + 15 × 86,400,000 ms`. At the cutoff, deny all history access through that term. Never fall back to another gym.
4. Recompute on renewal, staff departure, grant revocation and every access boundary without waiting for a scheduled job. Session loss or account disablement blocks the affected access immediately. Remove stale previews, cancel requests and drop late responses. Return a generic unavailable response for an inaccessible thread.
5. When a term activates, compare its `startsAt` with the previous activated term's cutoff for this person and gym. Before cutoff, carry forward the first membership ID in that uninterrupted series. At or after cutoff, use the new membership ID. Derive this from term dates for existing demo records. This works even if nobody opened chat during the gap.
6. Use that first membership ID and current staff tenure to select visible messages within the same conversation. Reset previews, cursors and read positions for a new join. Reject stale requests, including delayed retries, that refer to an earlier membership series. Recheck the same boundaries on reconnect, even when a browser missed the cutoff event.

## 4. Storage and delivery

**Records** — Keep the existing MongoDB replica set and Express API. Store dates in UTC and display them in India time.

| Record | Data and constraints |
| --- | --- |
| GymTrainer | Employment lifecycle from 2.1. Index by gym, trainer profile and state. |
| Conversation | The unique index uses `(gymId, trainer, partner, kind)`. Either participant can send first. The conversation ID survives membership renewal and rejoining. Staff work conversations use a separate kind and bind visible history to the current owner grant and staff tenure. |
| Message | Conversation ID, server-derived author and access references, request UUID, plain text, server time and sequence number. Bind member messages to the first membership ID in the series and the staff tenure. Index history by conversation, access references and sequence. Enforce uniqueness per conversation and sequence, and per sender and request UUID. |

**API** — Follow the existing [API contract](api-contract.md) under `/api/v1`. Keep staff lifecycle routes separate from chat. Pass the selected view and gym explicitly, then verify both. The linked contract lists the implemented inputs and responses.

| Operation | Purpose |
| --- | --- |
| `GET /chat/gyms`, `GET /chat/contacts` | Verify the caller's gym and role. Paginate eligible members for a current trainer and current trainers for an active member. Return display name, role and opaque ID only. Exclude self, duplicates, personal details and payment status. |
| `GET /chat/threads`, `GET /chat/threads/:id/messages` | Return authorized inbox summaries, whether sending is allowed, the next access change and visible history. Default 20, maximum 50. Support older and newer message cursors by sequence. |
| `POST /chat/threads`, `POST /chat/threads/:id/messages` | Either party can submit the first message. Resolve the gym and pair on the server. If concurrent inserts collide, retry against the winning conversation with the original request UUID and preserve both distinct sends. |
| `POST /chat/threads/:id/read` | Advance only the caller's read position to a displayed, valid sequence. Never move it backwards. Count only unread incoming messages. |
| `GET /chat/events` | Open one authenticated stream for the selected workspace and gym. Deliver changes only to eligible participants for that gym. Close the old stream on gym switch. |

**Send path** — Validate the origin, session and CSRF header. Use strict Zod input and the existing 8 KB JSON limit. Allow 1–1,000 trimmed characters, plain text rendering, per-user send limits and a connection cap. Within a transaction, recheck access, guard against concurrent termination by conditionally updating the active relationship, find or create the thread, increment its sequence and save the message. Publish only after commit. Retry with the same UUID and identical input returns the saved result after reauthorization. Reject changed input with that UUID. Never leave an empty thread after an invalid send.

**Live path** — Use same-origin Fetch with a server-sent event stream for change signals and normal HTTP writes for sends. This keeps the existing session and header checks and needs no new service or library. Socket.IO remains an [alternative](technology-options.md) if future two-way features justify it.

- Subscribe before loading the inbox. After a save, validate each recipient's current session in the store, account, relationship and time window before emitting a generic change signal. Never broadcast message content to a gym. The browser refetches authorized data and merges by server ID and sequence.
- On reconnect, subscribe again and refresh the inbox. Resume from the last contiguous sequence only if the gym, thread and visible history are unchanged. Otherwise discard cached messages and cursors before loading the authorized history. Retry temporary failures with capped backoff. Provide manual retry. Stop retries on session change or access denial.
- Recheck at the access cutoff and on revocation. Close stale streams and clear inaccessible data. Keep heartbeats, automatic reconnects and background refreshes from extending the 30-minute idle limit. Enforce the 12-hour absolute limit. Clean up on disconnect, workspace change and server shutdown. Test through the Vite proxy and built app.
- Limit the first build to one local API process. Keep message bodies, tokens and session IDs out of logs, URLs, browser storage and evidence. Use request IDs and status codes for debugging. Keep private responses uncached.

## 5. Dashboard experience

- **Member** — Open Chat within a gym profile. Choose a trainer or reply to their first message. Show an empty state for home-only training, pending payment or a gym with no trainers. During grace, replace the composer with the exact cutoff and a renewal link. Once grace ends, offer Join gym. After rejoining, show an empty conversation without an old preview.
- **Trainer** — Use New chat to find an eligible member or owner at the selected gym. Filter the inbox and contact list by Members or Owners. Show that gym's name in the header and each person once within the gym. Keep staff work messages separate. Disable sending during the member's read-only window.
- **Owner** — Reuse the current gym selector. Show staff conversations only. Keep the private reviewer dashboard unchanged.
- **Desktop and mobile** — Reuse the collapsible sidebar, neon accents, both themes and themed scrolling. Use an inbox and conversation side by side when space permits. On narrow screens, show one at a time and return to the same list position with Back. Keep the composer visible above the phone keyboard.
- **Interaction** — Show sending, sent, failed with retry, reconnecting and unavailable states. Preserve a failed draft in memory for that participant and thread only. Clear drafts and cached content when identity, role, gym or permission changes. Support keyboard navigation, visible focus, Enter to send, Shift+Enter for a new line, composition input, reduced motion and a polite new-message announcement. Avoid forced scrolling when reading history.
- **Routing** — Reuse `/account/<view>?tab=chat&gym=<id>&thread=<id>`. Require an authorized gym context. Clear the selected thread, cached data, cursors and badges on gym switch. Revalidate bookmarks and browser history. Ignore stale responses. Show the selected gym's unread counts only.

## 6. Implementation map

| Location | Planned change |
| --- | --- |
| [Shared profiles](../packages/profiles) | Add staff and chat Zod contracts and exported types beside recruitment. Register exports and type checking. |
| [API modules](../apps/api/src/modules) | Add staff lifecycle and chat policy, models, routes and event handling. Register models and routes with identity. Keep employment separate from owner grants and general membership access. |
| [Security](../apps/api/src/middleware/security.ts), [server](../apps/api/src/server.ts) | Reuse login and write protection. Support session revalidation without extending idle time and orderly stream cleanup. |
| [Web features](../apps/web/src/features) | Extend recruitment actions, dashboard navigation, Account and OwnerPanel. Add a shared chat inbox, conversation, composer and stream hook. Reuse the auth client's identity change handling. |
| [Demo seed](../apps/api/src/db/demo.ts), [API tests](../apps/api/tests), [browser tests](../tests/e2e) | Add isolated synthetic staff and history fixtures, staff tests, `chat.test.ts` and `chat.spec.ts`. Preserve the original six journeys. |

## 7. Acceptance and handoff

Use the [synthetic roster](demo/roster.json). The current applications are submitted or shortlisted. Construct active staff and earlier conversations explicitly in chat fixtures. For expiry cases, start the trainer's tenure and send the first message before the term ends.

| Scenario | Required result |
| --- | --- |
| `member4` at A and B, one trainer employed at both | Start simultaneously from both sides at A, then send at B. Expect one conversation at each gym with separate messages, previews, unread counts and events. Reject A's thread, cursor and retry key at B. Expire A and verify B stays writable. |
| `member1` home only, `member2` requested, `member3` awaiting payment | No eligible contacts or message access through those states. Add explicit rejected, future-start and active trial cases. |
| `member5` expired five days ago, `member6` expired twenty days ago | The first can read history only. The second cannot read or send. Test both sides and blocked retries immediately before, at and after expiry and the 15-day cutoff with an injected clock. |
| Activation one millisecond before, exactly at and after cutoff | Before cutoff, preserve history. At or after cutoff, classify as a new join, reuse the same gym conversation ID and show zero old messages or unread counts. Send a new message and verify only it appears. Test a pending payment, no login during the gap, repeated renewals, stale flags, old pagination, live reconnects and delayed retries. Preserve the one-trial limit and prior payment records. |
| `trainer1` as a member, `owner2` with two gyms, `admin1` as reviewer | No self-chat, cross-workspace previews, inherited branch access or reviewer access. Test direct API requests and copied URLs. |
| Two browser contexts, two tabs, concurrent send and departure | Ordered live replies, one saved copy per retry, monotonic unread state, missed-message recovery and immediate denial on revocation, logout or account switch. Test idle and absolute timeout on an open stream. |
| Malformed text, script-like input, session mismatch, oversized requests and rapid sends | Reject invalid writes, render text safely and enforce limits. Confirm inaccessible data is absent from responses, events and logs. |
| Mobile and desktop in dark and light themes | Check 320, 375, 768, 1024 and 1440px, long words, keyboard focus, drawer, reduced motion, zoom, empty states and offline retry. |

Run `npm run typecheck` and focused API or browser checks per part. At integration run `npm test`, `npm run test:e2e` and a two-session walkthrough with `npm run dev:demo`. Check [J1–J6](product/user-journeys.md) again. Use isolated test sessions without weakening login limits.

**Debugging order** — If a trainer is missing, check the workspace, gym, application, active tenure and membership dates in that order. If a message is missing, reload authorized history first. A saved message points to the stream or client merge. A missing record points to the write response, permissions or transaction.

After each part, update [PLANS.md](../PLANS.md), the [evidence log](../evidence/development-log.md) and this table with actual checks, limitations and the next review point. At completion update the demo guide and API contract. See the [build record](../evidence/development-log.md#eft-046--private-gym-chat) for completed checks and remaining review items.
