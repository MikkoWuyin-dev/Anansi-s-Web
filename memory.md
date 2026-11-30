# memory.md: where we are

Overwrite this file at the end of each task; don't append to it. 80 lines at most (`npm run docs:check`).
Durable knowledge goes to the document that owns it (see `AGENTS.md`), and the history goes in `git log`.

Updated: 2026-11-30, Phase 7 of v2 (completion) built and reviewed; waiting for the owner's SQL run and preview check.

## Now

- v2 is being built on the `v2` branch: an invite-only, 90-day articulation
  challenge for four members, Dec 1, 2026 to Feb 28, 2027. Spec 0014 holds the
  owner's approved overrides of v1, the twelve database rules, and each phase's
  acceptance criteria; v1's documents are archived in `docs/v1/`.
- `main` is still v1, live on its old host until Phase 9 takes it down.
- Phases 0 to 4 and 6 are built. Phase 5 waits on Peace's and Gift's
  invites. Phase 7 is in progress: built and reviewed, not yet merged.

## Last done (Phase 7)

- `supabase/migrations/20261130130000_yesterday_open.sql`: `yesterday_open()`
  gives yesterday's Lagos date until 06:00, then null; the app never reads
  the device clock. Two new rows in the SQL rule check.
- `src/data/cards.ts`: `setLink`, `yesterdayOpen`. `src/app/card.ts`: the
  link rules (`cleanLink`, `linkProblem`), the day sections, the fold.
- `src/app/CardScreen.tsx`: the link box, done state and edit, the
  "Yesterday" section, the folded cards with "Show them".
- `src/app/useDailyCards.ts` reads again whenever the page comes back into
  view; reads are numbered so a late one never overwrites a newer one, and a
  failed background read keeps the screen.
- Fresh review PASS after two P1 fixes; re-check PASS.

## Next

1. Owner: run `supabase/migrations/20261130130000_yesterday_open.sql` in the
   Supabase SQL editor, then `supabase/checks/rules_check.sql` (every row
   true). Until then a Phase 7 build shows "Couldn't load today's cards".
2. Owner: check the Phase 7 preview on a phone, then merge.
3. Owner: Peace's and Gift's invites and deck scripts when their Gmails come.
4. Phase 8 (streaks): Phase 8.2 is a product decision; ask before coding.

## What is not true

- Google's Testing mode does not stop a Gmail that is not a test user
  (seen on the preview): the invites table is the only lock that holds.
- Gate screens have no mode switch; they follow the phone's setting or the
  last saved choice until the member is in.
- Phase 6 has been seen on the owner's phone; Phase 7 not yet. Nothing in
  real Safari, and no real Android or iOS paste. Impeccable's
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
