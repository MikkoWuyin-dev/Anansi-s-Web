# memory.md: where we are

Overwrite this file at the end of each task; don't append to it. 80 lines at most (`npm run docs:check`).
Durable knowledge goes to the document that owns it (see `AGENTS.md`), and the history goes in `git log`.

Updated: 2026-12-01, Day 1 of the challenge; Phases 5 and 9 closed, so every phase of spec 0014 is built.

## Now

- The challenge is running: 90 Lagos days, 2026-12-01 to 2027-02-28, four
  members, each with an invite and a deck. No trial days (owner, 2026-11-30).
- v2 is live: `main` serves it on Vercel production at
  `https://anansis-web.vercel.app`, Phase 10 included. Work goes branch →
  pull request into `v2`, then `v2` → `main`.
- The roadmap has no phase after Phase 10. New work needs a spec first; its
  acceptance criteria start at AC-64.

## Last done (Phase 9 and Phase 5 closed)

- Owner, 2026-11-30: Peace's and Gift's invites and all four decks loaded; the
  two-tab join migration run in Supabase.
- Owner, 2026-12-01: the cleanup after 06:00 (cut-off `2026-12-01`), the
  look-first query then empty; the onboarding emails sent; all four members
  saw a real card, nothing broken reported.
- Spec 0014 is Built; the PRD carries the dates.

## Next

1. Run the challenge. Nothing is planned in the repository.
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
