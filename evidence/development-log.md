# Development log

## EFT-001–009 · Understand and prioritize

- **Source and objective** — Owner's EasyFitTrack master brief and product discovery conversation. [Prompt excerpts and round-level decisions](01-understand/discovery.md). Understand the full product and agree a competition scope before implementation.
- **Context** — Codex in the owner's IDE. Consolidated 12 December 2026, IST. Original per-round times and actual model settings unknown. See [model rationale](model-usage.md) and [capabilities](capabilities-used.md).
- **Approach** — Inspect the workspace read-only, interview the owner by domain, compare alternatives, record constraints and prioritize six connected journeys. The owner selected separate gym workspaces, full offline payments, a 15-day communications window and retained personal copies.
- **Observed** — Ran `pwd`, `ls -la`, `git status --short --branch`, `wc -lc` and `cat` on the supplied brief where applicable. The project directory was empty. Git reported that it was not a repository. No files were written during discovery.
- **Limits** — No real-user interviews, independent competition verification, application tests or commits. [Suggested manual captures](01-understand/discovery.md) remain unverified.

## EFT-010 · Plan and initialize documentation

- **Date and interface** — 12 December 2026, Codex IDE session. The resumed workspace check was observed at 21:45 IST. Actual model and effort unknown. [Recommendation](model-usage.md) · [capabilities](capabilities-used.md).
- **Objective and authorization** — [Owner's actual approval excerpts](02-plan/approval.md). Keep the approved scope and TypeScript choice available to future sessions. Leave code, dependency installation and infrastructure untouched.
- **Approach and decisions** — Recheck workspace after interruption, create persistent instructions and planning files, consolidate IDs without renumbering, mark proposals separately and verify the resulting links. TypeScript was chosen over JavaScript. Supporting technology choices remain open. The proposed 54 hours use all of the minimum development allowance.
- **Files created** — Root AGENTS.md, README.md, GOALS.md, PLANS.md, BACKLOG.md, CHANGELOG.md and .gitignore. Product vision, roles, journeys, requirements and MVP scope under docs/product/. ADR 0001 and supporting technology options under docs/. The evidence folder includes its guide, index, development log, model log, capability register, readiness assessment, discovery and approval records and collection guidance for stages 03–08.
- **Commands** — Rechecked `pwd`, `ls -la`, `git status --short --branch`, `wc -lc`, `command -v python3`, `command -v node` and `node --version`. Created directories with `mkdir -p`, wrote Markdown and ignore rules with shell heredocs and `printf`, inspected with `wc -l docs/product/*.md`, `ls -A` and `find . -type f | sort`. Ran the read-only Node check below. Private attachment paths omitted.
- **Issues and recovery** — First run was interrupted before writing. Confirmed the empty workspace on resumption. Git was still uninitialized. Kept it that way. No commit or remote reference exists.
- **Limits** — No framework setup, application checks, independent review or deployment. [Manual capture instructions](02-plan/approval.md) are pending. Continue with [planning session 2.1](../PLANS.md).

### Documentation check

Run from the workspace root with Node.js. This checks document structure and cross-references only.

```sh
node <<'NODE'
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict')
const read = file => fs.readFileSync(file, 'utf8')
const roots = ['README.md','AGENTS.md','BACKLOG.md','CHANGELOG.md','GOALS.md','PLANS.md']
const files = roots.concat(...['docs','evidence'].map(dir =>
  fs.readdirSync(dir, {recursive:true}).filter(f=>f.endsWith('.md')).map(f=>path.join(dir,f))))
assert(fs.existsSync('.gitignore'))
let links = 0
for (const file of files) {
  const body = read(file).replace(/^```[^]*?^```/gm,'')
  assert(body.startsWith('# '), file)
  for (const [,dest] of body.matchAll(/\]\(([^)]+)\)/g)) {
    if (/^(https?:|#)/.test(dest)) continue
    assert(fs.existsSync(path.resolve(path.dirname(file),dest.split('#')[0])), file+' -> '+dest)
    links++
  }
  for (const [,id] of body.matchAll(/REQ-(\d+)/g)) assert(+id>=1 && +id<=108,file)
  assert(!body.includes('/Users/'), file)
}
const rows = [...read('docs/product/requirements.md').matchAll(/^\| REQ-(\d{3}) \| (Must|Should|Could|Later|Open) \|/gm)]
assert.deepEqual(rows.map(r=>+r[1]),Array.from({length:108},(_,i)=>i+1))
assert.equal(rows[86][2],'Open')
assert.equal((read('docs/product/user-journeys.md').match(/^\| J[1-6] \|/gm)||[]).length,6)
const parts=[...read('PLANS.md').matchAll(/^\| \d+ \| [\d–]+ \| (\d+) \|/gm)]
assert.equal(parts.length,10)
assert.equal(parts.reduce((sum,r)=>sum+Number(r[1]),0),54)
for (let i=1;i<=8;i++) assert(files.some(f=>f.startsWith('evidence/0'+i+'-')))
console.log(files.length,'Markdown files,',links,'local links, 108 ordered IDs, 6 journeys, 10 parts / 54 hours, 8 stage folders. PASS')
NODE
```

**Observed result, 12 December 2026** — PASS on local Node.js v24.16.0. Checked 27 Markdown files and 93 local links. Confirmed 108 ordered requirement IDs, six journey rows, ten proposed parts totaling 54 hours and all eight evidence stage folders. Spot-checked requirement boundaries with `grep`, reviewed the workspace with `ls -la` and inspected the check with `tail`. The priority mapping is a planning interpretation, recorded separately from owner approval. These checks do not validate application behavior.

## EFT-011 · Plan the frontend and submission calendar

**12 December 2026, 21:58 IST** · Codex IDE session. Actual model and effort unknown. [Recommendation](model-usage.md) · [Capabilities](capabilities-used.md).

The owner's message in this session follows, with formatting artifacts omitted.

> 1. Tailwind CSS
> 2. Yes, React, vite and typescript
> 3. I will try to complete all things and submit the project next month on 9th-10th of january 2027 before if completed early

- **Objective and method** — Read project instructions and recent decisions, record Tailwind CSS over CSS Modules or Material UI, then calculate a schedule for readiness on 9 January. Reserve 10 January as a fallback. The dates are an owner target. Official competition timing remains unverified.
- **Edits** — Added docs/decisions/0002-frontend.md. Updated ADR 0001, docs/technology-options.md, AGENTS.md, README.md, GOALS.md, PLANS.md, BACKLOG.md, CHANGELOG.md and the evidence index, capability, model and development logs.
- **Commands** — Inspected with `pwd`, `ls -la`, `cat`, `head` and `grep`. Used inline `node` to calculate day ranges, updated Markdown with `apply_patch`, and checked the calendar and documentation locally.
- **Constraint** — The old allocation put five hours into each of two individual days. Adjacent parts now share days with three hours allocated per day. Planning assumes approval by 14 December and daily availability. Implementation and publishing remain unapproved. No commit or application tests.
- **Observed results** — The Node documentation check above passed for 28 Markdown files, 109 local links, 108 ordered IDs, six journeys, ten parts totaling 54 hours and eight stage folders. An additional inline Node check matched every date range to its cumulative hours and verified 18 build days, eight reserve days, one fallback day and the approved tools in five planning documents.
- **Manual capture pending** — EasyFitTrack/Codex-Evidence/02-Plan/EFT-011-frontend-calendar.png. Show the owner response, decision and schedule, with actual model selection if visible. Keep any supported sanitized export private.

## EFT-012 · Frontend decisions and documentation checkpoint

12 December 2026 · Codex IDE session. Actual model GPT-6.2 Sol. Reasoning effort unverified. A medium effort is suitable for documentation consistency and Git checks.

The owner approved React Router, React Hook Form and Zod, and the initial React state, Context and Fetch plan. They asked to commit the docs and evidence alongside those decisions. The approval is recorded in [ADR 0002](../docs/decisions/0002-frontend.md). This entry is included in the corresponding local checkpoint.

Git reported no local repository. The initial `git init -b main` hit a filesystem restriction and succeeded with approval. A read-only `git ls-remote --symref` required network permission and then returned no remote refs. The checkpoint covers the root planning files, project docs, evidence and ignore rules. See the local Git log for the commit reference.

The Node documentation check passed for 28 Markdown files, 115 local links and 108 ordered requirements. A targeted `rg` scan returned no matches for common credential patterns or absolute home paths.

Manual capture pending. Save the owner approval and local commit summary as `EFT-012-docs-checkpoint.png` in EasyFitTrack/Codex-Evidence/02-Plan/. Show the actual model setting if visible.
