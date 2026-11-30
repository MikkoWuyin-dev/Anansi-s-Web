# memory.md: where we are

Overwrite this file at the end of each task; don't append to it. 80 lines at most (`npm run docs:check`).
Durable knowledge goes to the document that owns it (see `AGENTS.md`), and the history goes in `git log`.

Updated: 2026-11-30, Phase 9 of v2 (deploy and onboard) in progress; launch is Dec 1.

## Now

- v2 is being built on the `v2` branch: an invite-only, 90-day articulation
  challenge for four members, Dec 1, 2026 to Feb 28, 2027. Spec 0014 holds the
  owner's approved overrides of v1, the twelve database rules, and each phase's
  acceptance criteria; v1's documents are archived in `docs/v1/`.
- `main` is still v1 until the owner merges `v2` into it (Phase 9); then
  Vercel production serves v2. The app runs the challenge from Dec 1:
  nothing is dealt by hand or backfilled (owner, 2026-11-30).
- Phases 0 to 4 and 6 to 8 are built. Phase 5 waits on Peace's and Gift's
  invites. `my_streaks()` is live in Supabase (owner, 2026-11-30).

## Last done (Phase 8)

- `supabase/migrations/20261130150000_streaks.sql`: `private.streak_counts`
  (pure, fed hand-made dates by the rule check) and `public.my_streaks()` for
  the signed-in member. Open days (today; yesterday until 06:00) are skipped,
  the first closed gap ends the count; nothing is stored.
- The rule check gains the hand-made cases, a per-member check and refusals.
- `src/app/card.ts` `streakView`, `src/data/cards.ts` `myStreaks`, the line at
  the top of `src/app/CardScreen.tsx`; `useDailyCards.ts` reads it with the
  cards. After a break: the owner's option B, a fresh-start line, never the
  missed day.
- Fresh review PASS (no P0 or P1); its three P2s fixed. The owner's rule
  check run and phone check passed.

## Next

1. Owner (Phase 9): merge `v2` into `main`; set Supabase's Site URL to the
   production address; Peace's and Gift's invites and decks; delete v1 from
   pxxl; delete the test cards (`supabase/README.md`); send the message.
2. Then all four sign in on production; a docs-only PR marks Phase 9 built.
3. Phase 10 (polish): spec first.

## What is not true

- Google's Testing mode does not stop a Gmail that is not a test user
  (seen on the preview): the invites table is the only lock that holds.
- Gate screens have no mode switch; they follow the phone's setting or the
  last saved choice until the member is in.
- The agent has seen nothing in real Safari, and no real Android or iOS
  paste. Impeccable's detector has not run (its launcher is refused in the
  agent environment).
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
