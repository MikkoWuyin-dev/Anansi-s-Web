# memory.md: where we are

Overwrite this file at the end of each task; don't append to it. 80 lines at most (`npm run docs:check`).
Durable knowledge goes to the document that owns it (see `AGENTS.md`), and the history goes in `git log`.

Updated: 2026-11-30, Phase 10 (polish) built on branch `phase-10-polish`, waiting for the owner's checks.

## Now

- v2 is live: `main` serves it on Vercel production at
  `https://anansis-web.vercel.app`. Work goes branch → pull request into
  `v2`, then `v2` → `main`.
- An invite-only, 90-day articulation challenge for four members. The start
  date is not set (2026-11-30: Dec 10 or 15, or Jan 10 or 15). Before it, the
  members try the live app for a few days.
- Phases 0 to 4 and 6 to 8 are built. Phase 5 waits on Peace's and Gift's
  invites and decks. Phase 9 is open until the start day (AC-50, 51, 53, 54).
  Phase 10 (AC-55 to AC-63) is in progress.

## Last done (Phase 10)

- Audit of every state at 390px and desktop, light and dark, behind the real
  headers: one P1 fixed (keyboard focus after a pick). Keyboard path passes.
- Security headers and a strict CSP in `vercel.json`; `npm run build:check`
  (in `verify`) enforces the bundle budgets (MCD §6) and the pre-paint hash.
- `20261130170000_join_race.sql`: two tabs joining at once both get in.
  Reproduced and fixed on local Postgres; the owner still has to run it.
- `useDailyCards` has unit tests (jsdom + Testing Library, dev only).
- Install as an app: manifest and icons, no service worker, no offline mode.
- The greeting by first name ("Hey there, Peace!", seven openings by date) is
  the start-of-day headline (the owner's choice of three variants); none once
  the day has cards.

## Next

1. Owner: ran the join-race migration and `rules_check.sql` in Supabase and
   checked the Phase 10 preview on a phone, sign-in included (2026-11-30, before
   the greeting moved into the hero); check it again, then merge.
2. Then a docs-only PR marks Phase 10 built, and a `v2` → `main` PR takes it
   to production, well before the start date.
3. Owner: Peace's and Gift's invites, then their deck scripts.
4. Owner, on the start day after 06:00: the cleanup, then the onboarding
   message (it now says "install it as an app"); then a docs-only PR closes
   Phase 9 (and Phase 5).

## What is not true

- Google's Testing mode does not stop a Gmail that is not a test user: the
  invites table is the only lock that holds.
- Trial days do not keep topics secret: a dealt card shows its title (and its
  angle behind Hint); the cleanup returns those topics to the deck, already seen.
- The greeting's first name is the first word of the Google account's name,
  not a name the owner typed; nobody has checked the four real accounts.
- On a Vercel preview, CSP errors about `vercel.live` are Vercel's own
  toolbar being blocked, not the app; production has no toolbar.
- Chrome's automatic install prompt does not appear (no service worker); the
  menu's "Install app" works.
- The agent has seen nothing in real Safari, no real Android or iOS paste, no
  real install, and no Google sign-in under the new CSP.

## Open risks

- MEDIUM: a wrong CSP breaks sign-in; only the preview can prove it isn't.
- LOW: a future HeroUI component that injects a `<style>` would be blocked by
  `style-src 'self'`; check the browser console after adding one.
- LOW: glass blur on low-end Android; where blur is missing the sheet goes
  solid (`@supports not`), not yet seen on a real device.
- LOW: npm tokens that bypass two-factor end in January 2027; Dawnform should
  move to trusted publishing before then.
