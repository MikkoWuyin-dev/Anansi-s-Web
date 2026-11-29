# memory.md: where we are

Overwrite this file at the end of each task; don't append to it. 80 lines at most (`npm run docs:check`).
Durable knowledge goes to the document that owns it (see `AGENTS.md`), and the history goes in `git log`.

Updated: 2026-11-30, Phase 4 of v2 built (sign-in and invite gate); waits for the owner's check on the preview.

## Now

- v2 is being built on the `v2` branch: an invite-only, 90-day articulation
  challenge for four members, Dec 1, 2026 to Feb 28, 2027. Spec 0014 holds the
  owner's approved overrides of v1, the twelve database rules, and each phase's
  acceptance criteria; v1's documents are archived in `docs/v1/`.
- `main` is still v1, live on its old host until Phase 9 takes it down.
- Phases 0 to 3 are built (the owner's Supabase run of the schema and the
  check passed on 2026-11-29). Phase 4 is built and waits for AC-20.
- The v1 ritual still runs inside the shell, now behind the gate, until Phase 6.

## Last done (Phase 4)

- `src/data/supabase.ts`: one client from `VITE_SUPABASE_URL` and
  `VITE_SUPABASE_PUBLISHABLE_KEY` (PKCE flow). Missing settings or a key that
  starts `sb_secret_` give a "not set up" screen instead of a client.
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

1. Owner: add the four invites in the Supabase SQL editor, then sign in on
   the Phase 4 preview with an invited and an uninvited Gmail (AC-20). Then
   flip Phase 4 to built.
2. Phase 5: export the four approved decks to CSV (owner_email, number,
   title, angle) for the owner to import.
3. Phase 6: one reusable slide-up sheet for phones (owner, 2026-11-29); decide
   there whether v1's History survives, since the v2 PRD does not include it.

## What is not true

- Nothing has signed in against the real Supabase or Google yet: the browser
  checks used a stand-in that answers like Supabase.
- Google's Testing mode refuses any Gmail that is not a test user before the
  app sees it, so the app's "not on the list" screen is reached only by a
  test user who has no invite.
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
