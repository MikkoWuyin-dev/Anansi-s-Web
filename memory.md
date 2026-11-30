# memory.md: where we are

Overwrite this file at the end of each task; don't append to it. 80 lines at most (`npm run docs:check`).
Durable knowledge goes to the document that owns it (see `AGENTS.md`), and the history goes in `git log`.

Updated: 2026-11-30, Phase 5 of v2 in progress (load the decks); scripts handed to the owner.

## Now

- v2 is being built on the `v2` branch: an invite-only, 90-day articulation
  challenge for four members, Dec 1, 2026 to Feb 28, 2027. Spec 0014 holds the
  owner's approved overrides of v1, the twelve database rules, and each phase's
  acceptance criteria; v1's documents are archived in `docs/v1/`.
- `main` is still v1, live on its old host until Phase 9 takes it down.
- Phases 0 to 4 are built. Phase 4's AC-20 passed on the preview on
  2026-11-30. Two of the four invites are loaded; Peace's and Gift's
  follow when they send their Gmails.
- The v1 ritual still runs inside the shell, now behind the gate, until Phase 6.

## Last done (Phase 4)

- `src/data/supabase.ts`: one client from `VITE_SUPABASE_URL` and
  `VITE_SUPABASE_PUBLISHABLE_KEY` (PKCE flow). Missing settings or a key that
  starts `sb_secret_` give a "not set up" screen that names the failed
  check (never a value) instead of a client.
- `src/data/members.ts`: `joinChallenge` calls `join_challenge()` and turns
  `anansi:<reason>` into a refusal.
- `src/app/gate.ts` (pure state and copy) and `src/app/Gate.tsx`: Google
  sign-in, the join, one screen per refusal, and the account line with
  sign-out (this device only). The app is drawn only for a member row.
- Checked in Chromium against an intercepted fake Supabase at phone and
  desktop widths in both modes: every gate screen, the authorize request
  (Google, PKCE, same-origin return), account switching, sign-out, a
  cancelled sign-in and reduced motion.

## Next

1. Owner: run Michael's and Gabriel's deck scripts in the SQL editor, then
   tick them in `docs/scope/scope.md`.
2. Owner: add Peace's and Gift's invites when their Gmails arrive (the SQL
   is in the Phase 4 pull request), then run their deck scripts. Gift's deck
   has no recorded verdicts yet: the owner approves it first.
3. Deck scripts are made from the Topic Decks doc's markdown export and
   handed over in chat, never committed: this repo is public (AC-23). A new
   session regenerates them from the doc.
4. Phase 6: one reusable slide-up sheet for phones (owner, 2026-11-29); decide
   there whether v1's History survives, since the v2 PRD does not include it.

## What is not true

- Google's Testing mode does not stop a Gmail that is not a test user
  (seen on the preview): the invites table is the only lock that holds.
- Gate screens have no mode switch; they follow the phone's setting or the
  last saved choice until the member is in.
- Impeccable's detector has not run (its launcher is refused in the agent
  environment). Nothing has been seen on a real phone.

## Open risks

- MEDIUM: `@supabase/supabase-js` brings its realtime, storage and functions
  clients into the one bundle; compare `npm run build` against the `v2`
  branch before it, and set the budget in Phase 10.
- MEDIUM: HeroUI's full stylesheet is large; Phase 10 sets the CSS budget.
- MEDIUM: a preview whose address is not in Supabase's Redirect URLs returns
  to the Site URL (production, still v1) after Google.
- LOW: glass blur on low-end Android, untested until Phase 10.
- LOW: npm tokens that bypass two-factor end in January 2027; Dawnform should
  move to trusted publishing before then.
