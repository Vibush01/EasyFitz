# EFT-020 · Stage 3 Parts 1–4 GitHub checkpoint

13 December 2026 · The owner authorized a commit and push with evidence. GitHub accepted [implementation commit 24d5b66](https://github.com/Vibush01/EasyFitz/commit/24d5b66b3453770c4bf426637dcdf9ae2c2eeae3) on main. Immediately after the push, `git ls-remote origin refs/heads/main` matched local HEAD at `24d5b66b3453770c4bf426637dcdf9ae2c2eeae3`. This follow-up evidence entry points to that implementation revision.

- The checkpoint includes the workspaces, lockfile, synthetic roster, [setup guide](../../README.md), [build captures](../03-build/README.md) and [tests](../04-test/README.md).
- Pre-push checks passed for TypeScript, 22 API tests, the compiled build and ten Chrome tests. The browser journeys include registration, role switching, gym review and a signed-out public listing.
- Both local credential sheets were ignored. A check of all 95 indexed files found no matching demo passwords. The demo generates private credentials on each fresh installation.
- Delivery was a source push. For a local replay, check out the linked revision in a separate working directory and run `npm ci`, then `npm run dev`. The preceding planning revision was [75c10e7](https://github.com/Vibush01/EasyFitz/commit/75c10e7cf2a9af11aa36612df42b9922605df864). For rollback on a shared branch, review and test a revert before publishing it.

## MANUAL EVIDENCE REQUIRED

- [ ] Save the GitHub commit page showing the repository, revision and summary as `EasyFitTrack/Codex-Evidence/07-Ship/EFT-020-checkpoint.png`.
- [ ] Save the passing terminal totals as `EasyFitTrack/Codex-Evidence/04-Test/EFT-020-checks.png`. Crop private paths. If available, keep a sanitized session export in the private 07-Ship folder.

[Evidence index](../evidence-index.md)
