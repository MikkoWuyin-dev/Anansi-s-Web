# ANANSI'S WEB
## Build Roadmap — v2

**Date:** 2026-11-29
**Companions:** `docs/PRD.md` (v2 product truth), `docs/MCD.md` (v2 technical truth), spec 0014 (the overrides and rules). The v1 roadmap is kept at `docs/v1/BUILD_ROADMAP.md`.

Phase status is stated once, in the phase map's Status column, and each phase heading carries the same word; `npm run docs:check` fails when they disagree. Each phase is one pull request into the `v2` branch, reviewed on its Vercel preview before it merges. Hours are estimates from the build plan.

## Phase map

| Phase | Name | Status | Done when | Hours |
|---|---|---|---|---|
| 0 | Decisions and accounts | built | Supabase project, Google client and Dawnform package ready | 1.5 |
| 1 | Strip and upgrade | built | 3D world gone, React 19, glass page renders in light and dark | 3 |
| 2 | Palette and shell | built | Every palette pair measured; shell critique has no P0 or P1 | 3 |
| 3 | Database and rules | built | The SQL check script refuses every forbidden action | 3 |
| 4 | Sign-in and invite gate | built | Invited Gmail gets in, uninvited one is refused, on the preview | 2 |
| 5 | Load the decks | built | Deck counts match the approved decks | 1.5 |
| 6 | Daily card | built | Refresh never deals a new card; two devices stop at 3 cards | 4 |
| 7 | Completion | built | A link after 06:00 next day is refused (noon since Phase 11) | 2 |
| 8 | Streaks | built | Hand-made test dates give the right numbers | 2 |
| 9 | Deploy and onboard | built | All members sign in and see a real card | 2 |
| 10 | Polish | built | No P0 or P1 issues left | 2 |
| 11 | Noon deadline | in progress | A link at 07:00 the next day is accepted, one at 12:00 refused | 1 |

## Phase 0 — Decisions and accounts (BUILT)

Done by the owner on 2026-11-29: the Supabase project, the Google client in Testing mode (which, as seen on 2026-11-30, does not keep out a Gmail that is not a test user), email sign-in off, Vercel connected, Dawnform published to npm (0.2.2 is the version v2 installs).

## Phase 1 — Strip and upgrade (BUILT)

1a: remove the 3D world and the static host's Worker, move to React 19, add `vercel.json`, re-baseline the docs on v2. 1b: install Tailwind v4, HeroUI v3 and Dawnform from the public npm registry, and render the glass canvas in light and dark. Both landed on 2026-11-29. Acceptance criteria are in spec 0014.

## Phase 2 — Palette and shell (BUILT)

The `anansi` skin over Dawnform's tokens, the app shell, the mode switch, themed focus rings, selection and scrollbars, then a full design critique of the shell. Landed on 2026-11-29; acceptance criteria are in spec 0014.

## Phase 3 — Database and rules (BUILT)

The four tables, the twelve rules, row-level security and the Lagos date default, as migration files run in the Supabase SQL editor, with a SQL check script. Reviewed by a fresh agent against spec 0014's rules. Written and checked locally on 2026-11-29; the owner's run in Supabase passed the same day (spec 0014, AC-14). How to run it: `supabase/README.md`.

## Phase 4 — Sign-in and invite gate (BUILT)

Google sign-in, a member row created on first sign-in for invited emails only, a clear refusal screen, sign-out. Criteria: spec 0014, AC-16 to AC-20. Built on 2026-11-30; the owner's sign-in check on the Vercel preview passed the same day (AC-20).

## Phase 5 — Load the decks (BUILT)

The approved decks loaded by one SQL script per member, run by the owner in the Supabase SQL editor once that member's invite exists. Criteria: spec 0014, AC-21 to AC-23. Changed from CSV on 2026-11-30: a script finds the owner from the invite's niche, so no email is typed, and it refuses a second run or a missing invite. Michael's and Gabriel's decks first, then Peace's and Gift's after their invites; all four loaded by the owner on 2026-11-30.

## Phase 6 — Daily card (BUILT)

The card screen over the database functions Phase 3 already built (`deal_card`, `pick_card`, `lagos_today`): deal on a tap, re-roll, pick and switch, the hint tap, History in a reusable slide-up sheet. The v1 client-side picker and public pool are removed here. Criteria: spec 0014, AC-24 to AC-33. Reviewed by a fresh agent. The overnight case moves with the link box to Phase 7. Built on 2026-11-30 (PR #9); the owner's check on the Vercel preview, on a phone, passed the same day.

## Phase 7 — Completion (BUILT)

Paste the link, lock the pick, edit until 06:00 the next day, and the overnight case moved here from Phase 6 (yesterday's cards stay usable until 06:00). One read-only database function, `yesterday_open()`, so the app never reads the device clock. Criteria: spec 0014, AC-34 to AC-40. Reviewed by a fresh agent. Built on 2026-11-30 (PR #11); the owner ran the SQL in Supabase (rule check all true) and checked the preview on a phone the same day.

## Phase 8 — Streaks (BUILT)

Current and longest streak worked out from completions by one read-only database function, `my_streaks()`, never stored. One quiet line at the top of the daily card screen; after a break, a fresh-start line, never the missed day. Criteria: spec 0014, AC-41 to AC-47. Reviewed by a fresh agent. Built on 2026-11-30 (PR #13); the owner ran the migration and the rule check in Supabase and checked the preview on a phone the same day.

## Phase 9 — Deploy and onboard (BUILT)

Production on Vercel at `https://anansis-web.vercel.app`, Supabase pointed at it, every invite and deck loaded, the test cards removed, and v1 deleted from its old host. The app runs the challenge from its first day, so nothing is dealt by hand or backfilled (owner, 2026-11-30). Production went live on 2026-11-30; the challenge runs from 2026-12-01 to 2027-02-28, with no trial days (owner, 2026-11-30 evening). On 2026-12-01 the owner ran the cleanup after 06:00, sent the onboarding emails, and all four members had a real card, which closed the phase. Criteria: spec 0014, AC-48 to AC-54. A fresh agent reviews the whole of v2 before production.

## Phase 10 — Polish (BUILT)

Empty, loading and error states, a phone check at 390px, the keyboard path, and an audit with no P0 or P1 issues left. Approved by the owner on 2026-11-30 with three additions: security headers, bundle budgets enforced by `npm run verify`, and the two-tab first sign-in fixed; plus hook tests, an icon for installing it as an app, and a greeting by first name. Criteria: spec 0014, AC-55 to AC-63. A fresh agent reviewed it (pass with fixes, all fixed). Built in PR #18; production gets it through the next `v2` → `main` pull request.

## Phase 11 — Noon deadline (IN PROGRESS)

The link deadline moves from 06:00 to 12:00 noon the next day, Day 1 included, because the members found 06:00 too early to research, record and edit (owner, 2026-12-01). One database function changes; the screen's words follow, and a yesterday already done no longer sits above today in the morning. Criteria: spec 0015, AC-64 to AC-68. Reviewed by a fresh agent.
