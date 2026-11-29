# memory.md: where we are

Overwrite this file at the end of each task; don't append to it. 80 lines at most (`npm run docs:check`).
Durable knowledge goes to the document that owns it (see `AGENTS.md`), and the history goes in `git log`.

Updated: 2026-11-29, Phase 1 of v2 built (1a merged into `v2`; 1b in review).

## Now

- v2 is being built on the `v2` branch: an invite-only, 90-day articulation
  challenge for four members, Dec 1, 2026 to Feb 28, 2027. Spec 0014 holds the
  owner's approved overrides of v1 and the twelve database rules; v1's
  documents are archived in `docs/v1/`.
- `main` is still v1, live on its old host until Phase 9 takes it down.
- Phase 0 done by the owner; Vercel serves `https://anansis-web.vercel.app`.
- Phase 1 built: no 3D world, React 19, Tailwind v4 + HeroUI v3 + Dawnform
  installed from the public npm registry, glass canvas in both modes. The v1
  ritual still runs on top until Phase 6.

## Last done (Phase 1b)

- `src/app/theme.css` imports Tailwind, HeroUI's styles and Dawnform's
  stylesheet in that order; `src/main.tsx` loads it before `styles.css`.
- `index.html` sets `data-skin="glass"` and the `dawnform-canvas` body class.
- `data-theme` and the `dark` class now mirror `data-mode` (pre-paint script
  and `applyMode`); `data-mode` stays the one authority.
- The built CSS grew sharply with HeroUI's full stylesheet; see `npm run build`.

## Next

Phase 2: the `anansi` skin over Dawnform's tokens (the trimmed palette in
`docs/MCD.md` §5), the shell, the mode switch, themed focus and selection, then
a full design critique of the shell.

## What is not true

- The glass canvas still uses Dawnform's violet, cyan and pink blooms, which
  clash with Anansi yellow and strawberry. Phase 2 replaces them.
- Tailwind's base layer now sits under v1's rules; v1's own rules still win,
  but small spacing changes are possible and were only checked at 390px.
- Nothing has been seen on a real phone, only in a headless browser.

## Open risks

- MEDIUM: HeroUI's full stylesheet is large; Phase 10 sets the CSS budget.
- MEDIUM: Phase 3 is the first database work in this repo.
- LOW: npm tokens that bypass two-factor end in January 2027; Dawnform should
  move to trusted publishing before then.
