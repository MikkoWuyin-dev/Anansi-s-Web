# AGENTS.md — Anansi's Web

Loaded at the start of every session, so it holds only what changes rarely. Anything with a number, a date, or "currently" belongs in `memory.md`. `npm run docs:check` keeps this file under 200 lines, its paths real, and every status honest.

## What this is

A daily articulation challenge. Each invited member gets one topic a day from their own deck, researches it, posts a video explaining it in their own words, and pastes the link back. North star: *make curiosity irresistible, then get out of the way.* Time-on-site is a failure signal, not a goal.

v2 is being built on the `v2` branch (spec 0014): React 19 + strict TypeScript + Vite, Dawnform + HeroUI v3 + Tailwind v4 (imported in order by `src/app/theme.css`); Google sign-in and Postgres through Supabase; hosted on Vercel. Since Phase 6 the daily card reads and writes only through the database; the browser keeps nothing but the light or dark choice. v1's documents are archived, unchanged, in `docs/v1/`.

## Commands

- Install: `npm ci` (Node ≥ 22.12)
- Dev server: `npm run dev` (http://127.0.0.1:5173)
- **Gate:** `npm run verify` must exit 0 before work is called done. It runs typecheck, tests, `docs:check`, build, then `build:check` (bundle budgets and the CSP hash). CI runs it on every push (`.github/workflows/verify.yml`).
- One test file: `npx vitest run src/app/card.test.ts`
- Decks are not in this repository (it is public): they load into Supabase by SQL script (spec 0014, AC-21 to AC-23).

## Where things live

Start with `memory.md` (current state, open risks, next step). Then read only the rows your task needs, and only the sections named.

| You need | Read |
|---|---|
| Product behaviour, scope, non-goals | `docs/PRD.md` (v2), then spec 0014 for the approved overrides of v1 |
| Architecture, contracts, schemas | `docs/MCD.md` (v2): stack §1, decisions §2, code map §3, data model §4, tokens §5, budgets §6, accessibility §7 |
| A feature's requirements and acceptance criteria | `docs/specs/` (one numbered spec per feature; the spec is the contract) |
| Build order, phase status, done-when lines | `docs/BUILD_ROADMAP.md` |
| Feature boundaries and slices | `docs/scope/scope.md` (kept by `/scope`) |
| Visual patterns already in use | `ui-registry.md` (kept by `/imprint`) |
| How v1 worked | `docs/v1/` (PRD, MCD, roadmap, scope, teardown; frozen, not path checked) |
| History and why something changed | `git log` |

## Code map

```
src/app/      the UI: invite gate, daily card screen, the sheet and History, mode switch, tokens in styles.css
src/data/     the Supabase client and one function per database action
src/state/    the mode choice in localStorage, through one storage seam
scripts/      docs:check; its rules in scripts/lib/, each with a test
supabase/     v2 schema migration and the SQL rule check, run by hand in the Supabase SQL editor
```

Boundary: `src/state/` imports only from itself and touches browser storage only in `storage.ts` (`src/state/purity.test.ts`). Screen rules live in pure files (`src/app/card.ts`, `src/app/gate.ts`) so they are tested without a browser.

## Invariants (owner approval needed to change)

Product (full text in `docs/PRD.md`; each v1 override approved in spec 0014):
- Show a card's title first; its angle stays behind a hint tap. No lesson.
- At most three cards per member per Lagos date (the first plus two re-rolls). Any revealed card can be picked and switched until a link is pasted.
- Each topic belongs to exactly one member's deck. A topic is used only when its card is completed.
- A day is completed only by a pasted video link, editable until 12:00 noon the next day (spec 0015).
- Current and longest streak, worked out from completions. No rest days. No XP, leaderboards, badges or compulsion notifications.
- Invite-only during the challenge. Google sign-in only.
- Non-goals: open sign-up, monetisation, AI-written topics at run time, speech analysis, checking that a link is real.
- Topics ship only after human review.
- Reduced motion is fully functional.

Technical:
- The state boundary above.
- The database enforces every rule in spec 0014; the browser only explains refusals. Lagos dates come from Postgres, never the device clock.
- The Supabase secret key never enters the repo, the app or a prompt; only the URL and publishable key are build settings.
- The mode has one authority: `<html data-mode>`. Tokens are selected by `:root[data-mode='light']`, never by a `prefers-color-scheme` media query (`src/app/tokens.test.ts` fails if one appears).
- Colours come from tokens, never hardcoded hex.
- Stored shapes are versioned (`{version: 1, ...}` under `anansi:v1:*`); unknown or malformed values fall back, refused writes are swallowed.

## When sources disagree

- Product behaviour: the PRD. Architecture and contracts: the MCD. One feature's details: its spec. What exists: the code and tests. Where we are: `memory.md`, checked against the code.
- Code doesn't prove intent, a doc doesn't prove something was built, and a passing suite doesn't prove the product is right.
- If resolving it would change behaviour, architecture, persistence, security or scope: stop, show the conflict and the options, and ask. If a doc is simply wrong, fix it in the same task and say so.

## Working rules

1. Do the task asked. No unrequested features, dependencies, abstractions, polish or refactors.
2. Before editing: `git status`, and preserve changes you didn't make. Read the relevant spec, code and tests.
3. Unclear and consequential (behaviour, architecture, persistence, scope): ask. Unclear but cheap to redo: take the most reasonable reading and say which.
4. A non-trivial feature with no spec gets one first via `/architect`, ratified by the owner. Anything marked as a product decision: ask, don't code.
5. Narrow tests while working, `npm run verify` before done. Never report a check you didn't run. Never weaken a test or a validator to get a pass.
6. For UI work, check it in a browser at desktop and phone widths, then `/imprint`. Say what you could not observe.
7. Re-read the full diff before finishing.

## Approval gates: ask first

- **Commit:** standing permission (owner, 2026-10-17) to commit at the end of each task once `npm run verify` passes. Committing work that failed or skipped the gate needs approval.
- Push, history rewrite, deploy, release.
- Deleting data or discarding changes you didn't make.
- Adding a dependency, or changing framework, runtime or major tool versions.
- Changing an approved architecture decision, a stored data shape, a security boundary, or product scope.
- Installing or enabling skills for external tools.

Everything else (reading, local edits, tests, local builds, the dev server) needs no approval.

## Knowledge upkeep

- Each fact lives in one file. Elsewhere, link to it.
- Never write a number a command can produce (test counts, bundle sizes, file counts). Write the command.
- Never record git state (committed, pushed, clean tree) in a document. Git knows it.
- At the end of a task, update only what became false:
  - `memory.md`: always. Overwrite it, don't append; 80 lines at most (`docs:check` enforces it).
  - The spec: status, acceptance criteria ticked, deviations noted.
  - `docs/BUILD_ROADMAP.md`: tick the step. `docs/scope/scope.md`: the feature's status.
  - `ui-registry.md`: after UI work, via `/imprint`.
  - PRD or MCD: only when behaviour or a contract changed, with owner approval.
  - `AGENTS.md`: only when a command, invariant, gate, boundary or gotcha changed.
- Commit messages carry the history: say what changed and why.
- Hit a trap the next agent would also hit? Add one line under Gotchas.

## Skills

Workflow skills in `skills/` (read the SKILL.md before using one):
`architect` (spec before a non-trivial feature), `develop` (build from a ratified spec), `test`, `check` (pre-merge review), `review` (post-feature report), `debug` (root cause), `recover` (diagnose before fixing), `imprint` (after UI work), `remember` (writes `memory.md`; keep its current shape and budget), `scope`, `sync` (reconcile this file, scope and specs), `audit` (bootstraps agent context files; adds only what is missing), `document` (PR body, changelog).

Everything else in `skills/` is reference material, not process. The `threejs-*` packs are left from v1 and no longer apply.

## Gotchas

- `docs:check` runs on Node's native type stripping: no `enum` or `namespace` in any code it imports.
- A refresh must never deal: `deal_card()` always deals when called, so only the deal and re-roll buttons may call it; everything else reads `daily_cards`.
- The pre-paint script in `index.html` must stay before `/src/main.tsx` and assign `data-mode` from the resolved value. `data-theme` and the `dark` class mirror it for Dawnform and HeroUI; only that script and `applyMode` set them.
- The preview webview may composite no frames: transitions sit at time 0 and screenshots fail. The reduced motion query cannot be emulated there either. Record such checks as unverified rather than guessing.
- `vercel.json`'s CSP allows the pre-paint script by its hash: change the script and `npm run build:check` prints the new hash to paste in. A new inline script or style needs the same; test sign-in on the preview after any CSP change.
- Tests that need a DOM say `// @vitest-environment jsdom` on line 1 and call `cleanup()` after each test (no globals, so Testing Library can't unmount by itself).
- Windows treats two files differing only in case as one file; give modules distinct stems.
- A spec whose code v2 removed is `Superseded`: it keeps its `Built` line and names its replacement on a `**Superseded by**:` line, and is not path checked.
- `VITE_*` settings are baked in at build time: after adding or renaming one in Vercel (type Config, Preview included), redeploy, or the old build keeps saying "not set up". That screen names the missing setting.
- A status is written twice in three places: roadmap phase map and phase heading, scope table row and section heading, spec `Status` and its `Built` line. `docs:check` fails unless both halves move together.

## Finish with

Outcome · files changed · checks run and their results · what isn't verified and why · next step, plus anything needing approval.
