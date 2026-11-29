# memory.md: where we are

Overwrite this file at the end of each task; don't append to it. 80 lines at most (`npm run docs:check`).
Durable knowledge goes to the document that owns it (see `AGENTS.md`), and the history goes in `git log`.

Updated: 2026-11-29, Phase 3 of v2 written and checked locally (database and rules).

## Now

- v2 is being built on the `v2` branch: an invite-only, 90-day articulation
  challenge for four members, Dec 1, 2026 to Feb 28, 2027. Spec 0014 holds the
  owner's approved overrides of v1, the twelve database rules, and each phase's
  acceptance criteria; v1's documents are archived in `docs/v1/`.
- `main` is still v1, live on its old host until Phase 9 takes it down.
- Phases 0 to 2 are built; Phase 3 waits only for the owner's run in Supabase.
  The v1 ritual still runs inside the shell until Phase 6.

## Last done (Phase 3)

- `supabase/`: one schema migration and one rule check, both run by hand in
  the Supabase SQL editor (`supabase/README.md`). Members write only through
  `join_challenge`, `deal_card`, `pick_card`, `set_link`; they read their own
  rows, and a topic only once it is dealt to them (`deck_remaining()` counts).
- Owner decisions on 2026-11-29: a topic's owner is its invite; a link is
  edited, never removed; the deck stays hidden until dealt.
- Checked against a local Postgres 16 with a stand-in for Supabase's auth
  schema and default grants; deliberately broken copies of the schema fail the
  check. A fresh reviewer agent's findings are fixed (see spec 0014, Phase 3).

## Next

1. Owner runs the migration, then the check, in the Supabase SQL editor
   (spec 0014, AC-14). Then Phase 3 is built.
2. Phase 4: Google sign-in and the invite gate in the app, calling
   `join_challenge` after sign-in.
3. Phase 6: one reusable slide-up sheet for phones (owner, 2026-11-29); decide
   there whether v1's History survives, since the v2 PRD does not include it.

## What is not true

- The schema has not run on Supabase itself; inserting into `auth.users` from
  the check assumes the SQL editor's `postgres` role may do so.
- The check cannot race two devices; the reviewer proved the per-member lock
  with two live sessions instead.
- Impeccable's detector has not run on the shell (its launcher is refused in
  the agent environment). Nothing has been seen on a real phone.

## Open risks

- MEDIUM: HeroUI's full stylesheet is large; Phase 10 sets the CSS budget.
- LOW: glass blur on low-end Android, untested until Phase 10.
- LOW: npm tokens that bypass two-factor end in January 2027; Dawnform should
  move to trusted publishing before then.
