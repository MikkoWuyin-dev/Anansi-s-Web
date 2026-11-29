# UI Registry — v2

The visual patterns in use, kept by `/imprint` after UI work. v1's registry, built for the 3D world, is kept at `docs/v1/ui-registry.md`.

## Tokens

All colours live in the two token blocks at the top of `src/app/styles.css` (`:root` for dark, `:root[data-mode='light']` for light); `src/app/tokens.test.ts` checks every pair. The roles: `surface` (canvas), `ink` (text), `dim` (secondary text, scrollbar, quiet markers), `yellow` (the one primary action), `black` (its label), `action-edge` (its 1px jet edge on paper), `focus` (yellow in dark, jet in light), `strawberry` (danger only), `glass` and `glass-edge`, `line` (edges of text-labelled controls and dividers), `bloom`, `selection` and `on-selection`. Motion: `--anansi-ease`, `--anansi-duration`, `--anansi-entrance`, `--anansi-blur`.

## Patterns

- **Skin.** `<html data-skin="anansi">` maps Dawnform's semantic tokens onto the palette in `styles.css`; Dawnform's own stylesheet is never edited. `<body class="dawnform-canvas">` paints the canvas with one jet bloom.
- **Shell.** `.shell` is a two-row grid: `.app-header` (wordmark left, `.controls` right) above `.app-main`, which centres the ritual. Side padding `clamp(1.25rem, 7vw, 8rem)`; safe-area insets respected.
- **Glass.** `.glass` (or Dawnform's `.card-surface`) is for the card and sheets only: the story card and the history panel. Radius `1.25rem`, padding `clamp(1.25rem, 4vw, 2.25rem)`. Never nest glass in glass.
- **Yellow.** Fills exactly one element per screen, `.action`. Nothing else is yellow except the dark-mode focus ring while a control is focused.
- **Controls.** Leaf radius `0.85rem 2.6rem` (actions) or `0.85rem 1.6rem` (header, fields, filters); 1px `line` edge; at least 44px tall (`min-height: 2.75rem`). A field whose edge is its only outline uses `dim`. Open or pressed state: ink edge and ink label.
- **Focus.** Controls: `3px solid var(--anansi-focus)`, offset 4px. Headings focused in code (story title, history heading): `2px solid var(--anansi-dim)`, offset 6px, radius `0.5rem`.
- **Mode switch.** A 2.75rem disc with an ink sun (dark) or ink moon (light), the glyph naming the mode the press moves to.
- **Reduced motion.** The `prefers-reduced-motion` block is the last rule in `styles.css`, so no later base rule can bring motion back.
