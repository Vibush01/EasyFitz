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

# EFT-024 · Stage 3 Part 5 source checkpoint

13 December 2026 · The owner requested publication of previous changes. [Commit b80b570](https://github.com/Vibush01/EasyFitz/commit/b80b570220f8c3de8444a77fabff0bad6ff05304) included 40 files covering verified gym discovery, the private database configuration loader, the public environment template, documentation and evidence. After the push, local HEAD and GitHub main matched at `b80b570220f8c3de8444a77fabff0bad6ff05304`.

Type checking, the build, 26 API tests and 12 Chrome tests passed before publication. Git ignored the private login files and environment file. A pattern scan of 102 indexed files returned no matches for the checked credentials and private paths. The [local setup](../../README.md) can replay this revision with the disposable demo. The subsequent Stage 2.6 review is separate.

## MANUAL EVIDENCE REQUIRED

- [ ] Capture the GitHub revision and summary in `EasyFitTrack/Codex-Evidence/07-Ship/EFT-024-checkpoint.png`.
- [ ] Capture pre-push totals in `EasyFitTrack/Codex-Evidence/04-Test/EFT-024-checks.png`. Crop private paths and unrelated tabs. Keep any supported sanitized session export in the private 07-Ship folder.

# EFT-027 · Stage 3 Part 6 source checkpoint

13 December 2026 · Pushed [1feef38](https://github.com/Vibush01/EasyFitz/commit/1feef38d99a43ba576e3e5f22565f5d848333e3f) to GitHub main at the owner’s request. Both `git rev-parse HEAD` and `git ls-remote origin refs/heads/main` returned `1feef38d99a43ba576e3e5f22565f5d848333e3f`. The tree was clean immediately after the push.

The checkpoint includes the API review, membership flows, tests, setup, screenshots and earlier delivery record. All 40 changed files passed the staged diff check. A scan of 110 indexed files found no matches for the checked credential and private path patterns. The private environment file and login sheet remained ignored. Type checks, 34 API tests, the build and 15 Chrome tests passed before publication. Replay the disposable demo using `npm ci` and `npm run dev:demo`. Part 7 is subsequent local work.

## MANUAL EVIDENCE REQUIRED

- [ ] Capture the GitHub commit page as `EasyFitTrack/Codex-Evidence/07-Ship/EFT-027-checkpoint.png`.
- [ ] Save the pre-push totals in `EasyFitTrack/Codex-Evidence/04-Test/EFT-027-checks.png`. Crop private paths and tabs. Keep any supported sanitized export in the private 07-Ship folder.

# EFT-029 · Part 7 source checkpoint · 13 December 2026

Published all 31 pending workout, documentation and evidence files to [GitHub main](https://github.com/Vibush01/EasyFitz/commit/f4e335650e7e0a083cb32391511bd82b7531b9cb). Type checking, the build, 39 API tests and 17 Chrome tests passed. The staged whitespace check and scan of 118 indexed files found no flagged credentials or private paths. The private sheet and environment file stayed ignored. After the push, local HEAD and the remote main reference matched and the working tree was clean. Part 8 began after this checkpoint.

## MANUAL EVIDENCE REQUIRED

- [ ] Capture the GitHub commit page and changed file count in `EasyFitTrack/Codex-Evidence/07-Ship/EFT-029-checkpoint.png`. Exclude private tabs and paths.

# EFT-033 · Stage 3 source checkpoints · 13 December 2026

The owner authorized all outstanding Stage 3 work for GitHub main. The [source history](https://github.com/Vibush01/EasyFitz/commits/main/) separates [Part 8 nutrition](https://github.com/Vibush01/EasyFitz/commit/ccd088afd9474bf22ecf338b5811f02f52cfb6ed), [Part 9 recruitment](https://github.com/Vibush01/EasyFitz/commit/bd97a7e162a0075e5fa0a224b51a71f89ea04af2) and Part 10, the commit containing this record. [Local checks](../04-test/README.md#eft-032--integration-and-reset--13-december-2026) cover all three.

Confirm publication by comparing `git rev-parse HEAD` with `git ls-remote origin refs/heads/main` at handoff. Use `git status -sb` to check for remaining files. The private environment and login sheets are excluded. The local preview is disposable and no public deployment is included.

## MANUAL EVIDENCE REQUIRED

- [ ] Save the three GitHub commits and matching main revision as `EasyFitTrack/Codex-Evidence/07-Ship/EFT-033-stage-3.png`. Exclude private tabs and paths.

# EFT-038 · Local review checkpoint

13 December 2026 · The local commit containing this record builds on Stage 3 revision `f9ac52b`. It includes the [Stage 4 access and startup fixes](../04-test/README.md#eft-034--stage-4-release-tests), [Stage 5 review and screenshots](../05-review/README.md) and [login mode update](../development-log.md#eft-037--demo-login). The latest local run passed TypeScript, both builds, 54 API tests and 28 Chrome tests. Earlier records retain the counts for their own runs. The private configuration and credential sheets remain excluded. GitHub publication and deployment are separate actions.

## MANUAL EVIDENCE REQUIRED

- [ ] Save a cropped view of the local commit summary and clean working tree as `EasyFitTrack/Codex-Evidence/07-Ship/EFT-038-local.png`. Exclude private paths and editor tabs.

# EFT-041 · Landing page and sidebar checkpoint

14 December 2026 · This checkpoint includes the [landing page, desktop sidebar and mobile drawer](../development-log.md#eft-040--landing-page-and-shared-navigation), screenshots and documentation. The preceding baseline is `f8653ea`. The owner authorized publication of both commits to GitHub main. The implementation checks passed with 54 API tests and 29 Chrome tests. Use the remote main revision to verify the source push. The private login sheet and environment file are excluded.

## MANUAL EVIDENCE REQUIRED

- [ ] Save the GitHub commit page and matching local revision in `EasyFitTrack/Codex-Evidence/07-Ship/EFT-041-checkpoint.png`.
