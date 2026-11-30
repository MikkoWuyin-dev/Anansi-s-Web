# memory.md: where we are

Overwrite this file at the end of each task; don't append to it. 80 lines at most (`npm run docs:check`).
Durable knowledge goes to the document that owns it (see `AGENTS.md`), and the history goes in `git log`.

Updated: 2026-11-30, v2 live on production; the challenge's start date is not set; Phase 10 (polish) next.

## Now

- v2 is live: `main` serves it on Vercel production at
  `https://anansis-web.vercel.app` (v1 is gone from main and from its old host).
  Work still goes branch → pull request into `v2`, then `v2` → `main`.
- An invite-only, 90-day articulation challenge for four members. The start
  date is not set (2026-11-30: Dec 10 or 15, or Jan 10 or 15); 90 days from
  whenever it starts. Before it, the members try the live app for a few days.
- Phases 0 to 4 and 6 to 8 are built. Phase 5 waits on Peace's and Gift's
  invites and decks. Phase 9 is open until the start day (AC-50, 51, 53, 54).

## Last done (Phase 9, so far)

- The owner merged v2 into main, set Supabase's Site URL and Redirect URLs,
  checked an invited and an uninvited sign-in on production, deleted v1 from
  pxxl. v1's last deploy file removed; `.env` files ignored.
- A fresh agent reviewed the whole of v2 before production: launch OK.
- `supabase/README.md` "Before launch": the test-card cleanup, with a
  `YYYY-MM-DD` start-date placeholder that errors if left in.

## Next

1. Phase 10 (polish): spec first (AC-55 onward), approved by the owner before
   code. Known items: security headers in `vercel.json`; two tabs signing in
   for the very first time at once can show "Can't reach the challenge" once.
2. Owner: Peace's and Gift's invites, then their deck scripts.
3. Owner, on the start day after 06:00: the cleanup, then the onboarding
   message; then a docs-only PR closes Phase 9 (and Phase 5).

## What is not true

- Google's Testing mode does not stop a Gmail that is not a test user: the
  invites table is the only lock that holds.
- Trial days do not keep topics secret: a dealt card shows its title (and its
  angle behind Hint); the cleanup returns those topics to the deck, already seen.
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
- LOW: glass blur on low-end Android; where blur is missing the sheet goes
  solid (`@supports not`), not yet seen on a real device.
- LOW: npm tokens that bypass two-factor end in January 2027; Dawnform should
  move to trusted publishing before then.
