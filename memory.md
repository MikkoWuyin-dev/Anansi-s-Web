# memory.md: where we are

Overwrite this file at the end of each task; don't append to it. 80 lines at most (`npm run docs:check`).
Durable knowledge goes to the document that owns it (see `AGENTS.md`), and the history goes in `git log`.

Updated: 2026-11-29, Phase 1a of v2 on the `v2` branch.

## Now

- v2 is being built on the `v2` branch: an invite-only, 90-day articulation
  challenge for four members, Dec 1, 2026 to Feb 28, 2027. Spec 0014 holds the
  owner's approved overrides of v1 and the twelve database rules; the v2 PRD,
  MCD, roadmap and scope replaced v1's, which are archived in `docs/v1/`.
- `main` is still v1, live on its old host until Phase 9 takes it down.
- Phase 0 is done by the owner: Supabase project, Google client in Testing
  mode with the members as test users, email sign-in off, Vercel connected
  at `https://anansis-web.vercel.app`.
- Topics: four decks approved in the owner's Topic Decks document, not yet in
  the repo; Phase 5 imports them into Supabase.

## Last done (Phase 1a)

- Removed the 3D world (the world folder, the WorldLayer, three.js, the
  react-three and react-spring packages) and the static host's Worker.
- Moved to React 19; the only code change it needed was the ref type on two
  heading props.
- The two values the app borrowed from the world now live in the app: the
  search pause and the mode type.
- Added `vercel.json` so every path reaches the app.
- Added a `Superseded` spec status to `docs:check`, with tests; specs 0005,
  0008, 0009 and 0013 use it.

## Next

Phase 1b: install Tailwind v4, HeroUI v3 and Dawnform, and render a blank glass
page in light and dark. It waits on Dawnform moving to the public npm registry
(owner's decision, 2026-11-29), so no install token is needed anywhere.

## What is not true

- The v1 ritual still runs, but its docs now live in `docs/v1/`; the v2 PRD
  does not describe it. Phase 6 replaces it.
- Nothing in v2 has been seen on a Vercel preview yet.
- Budgets are unset for v2 (`docs/MCD.md` §6); `npm run build` reports sizes.

## Open risks

- MEDIUM: React 19, Tailwind v4 and HeroUI v3 land together in Phase 1b.
- MEDIUM: Phase 3 is the first database work in this repo.
- LOW: the `threejs-*` skill packs in `skills/` are v1 reference material.
