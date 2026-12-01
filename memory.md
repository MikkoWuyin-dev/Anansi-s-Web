# memory.md: where we are

Overwrite this file at the end of each task; don't append to it. 80 lines at most (`npm run docs:check`).
Durable knowledge goes to the document that owns it (see `AGENTS.md`), and the history goes in `git log`.

Updated: 2026-12-01, Day 1 evening: Phase 11 (noon deadline, spec 0015) built in a branch.

## Now

- The challenge is running: 90 Lagos days, 2026-12-01 to 2027-02-28, four
  members, each with an invite and a deck. No trial days (owner, 2026-11-30).
- v2 is live: `main` serves it on Vercel production at
  `https://anansis-web.vercel.app`, Phase 10 included. Work goes branch →
  pull request into `v2`, then `v2` → `main`.
- Links close at 12:00 noon the next day, not 06:00 (owner, 2026-12-01; the
  members asked for 15:00; revisit if they push back). Spec 0015, AC-64 to
  AC-68; the next new criterion is AC-69.

## Last done (Phase 11, noon deadline)

- `private.link_deadline()` returns noon; everything that reads it follows
  (the lock, `yesterday_open()`, streaks, the deal filter). Day 1 included.
- Until noon a done yesterday is not drawn, so the greeting shows; one saved
  during the visit stays (`kept`, in the hook's state only).
- The rule check passes on local Postgres with the migration and fails on
  exactly the two noon rows without it.

## Before that (Phases 9 and 5 closed)

- Owner, 2026-11-30: Peace's and Gift's invites and all four decks loaded; the
  two-tab join migration run in Supabase.
- Owner, 2026-12-01: the cleanup after 06:00 (cut-off `2026-12-01`), the
  look-first query then empty; the onboarding emails sent; all four members
  saw a real card, nothing broken reported.
- Spec 0014 is Built; the PRD carries the dates.

## Next

1. Owner: run `20261201210000_noon_deadline.sql`, then `rules_check.sql`, in
   Supabase before 06:00 on 2026-12-02; then merge, then `v2` → `main`; then
   tell the group. Then a docs-only PR marks Phase 11 built.
2. Owner, before January 2027: delete `NPM_TOKEN` from Vercel, revoke the
   classic GitHub `read:packages` token, and move Dawnform to trusted
   publishing.
3. Possible, not requested: the open P2/P3 audit items (after "deck empty"
   the deal button stays live; Escape does not cancel a link edit; the
   manifest's theme colour is dark in light mode too).

## What is not true

- Google's Testing mode does not stop a Gmail that is not a test user: the
  invites table is the only lock that holds.
- Google's sign-in screen does not name the app: it shows the Supabase
  address. Naming it needs Google brand verification or a custom domain.
- On a Vercel preview, CSP errors about `vercel.live` are Vercel's own
  toolbar being blocked, not the app; production has no toolbar.
- Previews and production share one Supabase database: a card dealt on a
  preview is a real card on a real date.
- Chrome's automatic install prompt does not appear (no service worker); the
  menu's "Install app" works.
- The agent has seen nothing in real Safari, no real Android or iOS paste and
  no real install.

## Open risks

- LOW: a future HeroUI component that injects a `<style>` would be blocked by
  `style-src 'self'`; check the browser console after adding one.
- LOW: glass blur on low-end Android; where blur is missing the sheet goes
  solid (`@supports not`), not yet seen on a real device.
- LOW: a Flask rebuild for CS50 is planned for February 2027, inside the
  challenge's last weeks (PRD), while the challenge still runs on this app.
