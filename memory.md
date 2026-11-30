# memory.md: where we are

Overwrite this file at the end of each task; don't append to it. 80 lines at most (`npm run docs:check`).
Durable knowledge goes to the document that owns it (see `AGENTS.md`), and the history goes in `git log`.

Updated: 2026-11-30, Phase 6 of v2 (daily card) built on its branch, waiting for the owner's preview check.

## Now

- v2 is being built on the `v2` branch: an invite-only, 90-day articulation
  challenge for four members, Dec 1, 2026 to Feb 28, 2027. Spec 0014 holds the
  owner's approved overrides of v1, the twelve database rules, and each phase's
  acceptance criteria; v1's documents are archived in `docs/v1/`.
- `main` is still v1, live on its old host until Phase 9 takes it down.
- Phases 0 to 4 are built. Phase 5 waits on Peace's and Gift's invites.
  Phase 6 is in progress: built and reviewed, not yet merged or seen on the
  preview.

## Last done (Phase 6)

- `src/data/cards.ts`: `lagosToday`, `cardsOn` (reads only), `cardsBefore`
  (History), `dealCard`, `pickCard`; each turns `anansi:<reason>` into a refusal.
- `src/app/card.ts` (pure view and copy), `src/app/useDailyCards.ts` (reads on
  open and on focus; only the deal and re-roll taps call `deal_card`),
  `src/app/CardScreen.tsx`, the reusable `src/app/Sheet.tsx` (native modal
  dialog) and `src/app/HistoryList.tsx`.
- v1 removed: engine, journey stores, content pool and pipeline, Zustand.
  `src/state/` keeps only the mode choice. Specs 0001 to 0004 and 0010 are
  Superseded.
- Checked in Chromium against an intercepted fake Supabase at phone and
  desktop widths, light and dark, reduced motion. Fresh review: PASS after
  one P0 fix (focus return on Safari).

## Next

1. Owner: check the Phase 6 preview on a phone, then merge. On a real
   Supabase the first open shows "Get today's topic"; each tap deals for real.
2. Owner: add Peace's and Gift's invites when their Gmails arrive, then run
   their deck scripts (handed over in chat, never committed: AC-23).
3. Phase 7: the link box over `set_link`, the lock, the 06:00 window, and the
   overnight case (yesterday's open card between 00:00 and 06:00), moved here
   from Phase 6 by the owner on 2026-11-30.

## What is not true

- Google's Testing mode does not stop a Gmail that is not a test user
  (seen on the preview): the invites table is the only lock that holds.
- Gate screens have no mode switch; they follow the phone's setting or the
  last saved choice until the member is in.
- Nothing has been seen on a real phone or in real Safari. Impeccable's
  detector has not run (its launcher is refused in the agent environment).
- The hook `src/app/useDailyCards.ts` has no unit test: the repo has no DOM
  test library, and adding one needs owner approval.

## Open risks

- MEDIUM: `@supabase/supabase-js` brings its realtime, storage and functions
  clients into the one bundle; Phase 10 sets the budget from `npm run build`.
- MEDIUM: HeroUI's full stylesheet is large; Phase 10 sets the CSS budget.
- MEDIUM: a preview whose address is not in Supabase's Redirect URLs returns
  to the Site URL (production, still v1) after Google.
- LOW: glass blur on low-end Android; where blur is missing the sheet goes
  solid (`@supports not`), not yet seen on a real device.
- LOW: npm tokens that bypass two-factor end in January 2027; Dawnform should
  move to trusted publishing before then.
