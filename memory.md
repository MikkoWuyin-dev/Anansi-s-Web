# memory.md: where we are

Overwrite this file at the end of each task; don't append to it. 80 lines at most (`npm run docs:check`).
Durable knowledge goes to the document that owns it (see `AGENTS.md`), and the history goes in `git log`.

Updated: 2026-11-29, Phase 2 of v2 built (palette and glass shell).

## Now

- v2 is being built on the `v2` branch: an invite-only, 90-day articulation
  challenge for four members, Dec 1, 2026 to Feb 28, 2027. Spec 0014 holds the
  owner's approved overrides of v1, the twelve database rules, and each phase's
  acceptance criteria; v1's documents are archived in `docs/v1/`.
- `main` is still v1, live on its old host until Phase 9 takes it down.
- Phases 0 to 2 are built. The v1 ritual still runs inside the new shell until
  Phase 6 replaces it with the daily card.

## Last done (Phase 2)

- `data-skin="anansi"` maps Dawnform's tokens onto the trimmed palette
  (`docs/MCD.md` §5); lavender, the yellow glow, the beads and the orbit
  strands are gone. `ui-registry.md` lists the patterns.
- A header shell (wordmark, mode switch, History); glass only on the story card
  and the history panel; themed focus, selection and scrollbars.
- `src/app/tokens.test.ts` now also checks text on the glass, danger text,
  selected text and the focus ring on the glass.
- Critique by two isolated reviewers; its P1s were fixed (a second yellow on
  the focused story title, reduced motion overridden by later rules, header
  and filter targets under 44px).

## Next

Phase 3: the four tables, the twelve rules, row-level security and the Lagos
date default as migration files, with a SQL check script. A fresh reviewer
agent checks it against spec 0014's rules.

## What is not true

- Impeccable's detector has not run on the shell: the agent environment refused
  its launcher, so the browser evidence came from Playwright scripts.
- Nothing has been seen on a real phone, only in a headless browser.
- Open critique items (P2/P3), not fixed: the history panel sits in the page
  flow and opening it shifts the centred ritual; the glass has little behind it
  to blur; the shell carries no Anansi mark beyond the wordmark; the light-mode
  moon's cut-out shows against the bloom.

## Open risks

- MEDIUM: HeroUI's full stylesheet is large; Phase 10 sets the CSS budget.
- MEDIUM: Phase 3 is the first database work in this repo.
- LOW: glass blur on low-end Android, untested until Phase 10.
- LOW: npm tokens that bypass two-factor end in January 2027; Dawnform should
  move to trusted publishing before then.
