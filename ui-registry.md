# UI Registry — v2

The visual patterns in use, kept by `/imprint` after UI work. v2 starts fresh: the glass interface arrives in Phase 1b and Phase 2 (`docs/BUILD_ROADMAP.md`). v1's registry, built for the 3D world, is kept at `docs/v1/ui-registry.md`.

## Tokens

v1 tokens are in `src/app/styles.css`; Dawnform's Glass skin tokens come from its stylesheet via `src/app/theme.css`. Phase 2 replaces both with the `anansi` skin (`docs/MCD.md` §5).

## Patterns

- **Glass canvas.** `<html data-skin="glass">` and `<body class="dawnform-canvas">` give Dawnform's Glass background in both modes. The v1 ritual still sits on top of it until Phase 2 restyles it with the `anansi` skin.
