# Scope: Anansi's Web v2

An invite-only daily articulation challenge: each member gets one topic a day from their own deck, records and posts a video explaining it, and pastes the link back. The v1 scope is kept at `docs/v1/scope.md`.

**Build approach:** one pull request per roadmap phase, each reviewed on its Vercel preview (basis: `docs/BUILD_ROADMAP.md`).

## At a glance

| # | Feature | Phase | Status |
|---|---------|-------|--------|
| A | v1 ritual, engine and state | Enrolled | dropped |
| 1 | v2 foundation: strip and upgrade | 1 | done |
| 2 | Palette and glass shell | 2 | done |
| 3 | Database and rules | 3 | done |
| 4 | Sign-in and invite gate | 4 | done |
| 5 | Decks loaded | 5 | done |
| 6 | Daily card | 6 | done |
| 7 | Completion | 7 | done |
| 8 | Streaks | 8 | done |
| 9 | Deploy and onboarding | 9 | done |
| 10 | Polish | 10 | done |
| 11 | Noon deadline | 11 | in-progress |

## Enrolled

### A. v1 ritual, engine and state · dropped
The v1 daily ritual, selection engine, local stores and public topic pool, removed in Phase 6 (spec 0014, AC-32). Only the mode choice store stays, in `src/state/`.

## v2

### 1. v2 foundation: strip and upgrade · done
spec [0014](../specs/0014-v2-foundation.md)

- [x] Remove the 3D world, its libraries and tests
- [x] React 19
- [x] Static host Worker removed, `vercel.json` added
- [x] Docs re-baselined on v2, v1 archived in `docs/v1/`
- [x] Tailwind v4, HeroUI v3 and Dawnform installed; glass page in light and dark

### 2. Palette and glass shell · done
spec [0014](../specs/0014-v2-foundation.md)

- [x] The `anansi` skin over Dawnform's tokens, trimmed palette
- [x] Header shell, mode switch following the phone with a manual override
- [x] Glass on the card and sheets only; themed focus, selection, scrollbars
- [x] Palette pairs measured; shell critique with no P0 or P1

### 3. Database and rules · done
spec [0014](../specs/0014-v2-foundation.md) · how to run: [`supabase/README.md`](../../supabase/README.md)

- [x] The four tables, row-level security, the Lagos date default
- [x] The twelve rules, held by constraints, the card trigger and the member functions
- [x] The SQL rule check, passing locally; fresh-agent review
- [x] The owner's run in the Supabase SQL editor passes

### 4. Sign-in and invite gate · done
spec [0014](../specs/0014-v2-foundation.md)

- [x] The Supabase client from the two public build settings
- [x] Google sign-in, then `join_challenge()`; the app is drawn only for a member
- [x] A kind refusal screen for each refusal, and sign-out on this device
- [x] The owner's check on the Vercel preview: invited gets in, uninvited is refused

### 5. Decks loaded · done
spec [0014](../specs/0014-v2-foundation.md)

- [x] Michael's deck loaded
- [x] Gabriel's deck loaded
- [x] Peace's deck loaded (after her invite)
- [x] Gift's deck loaded (after her invite; the owner approved the deck on 2026-11-30)

### 6. Daily card · done
spec [0014](../specs/0014-v2-foundation.md) (AC-24 to AC-33)

- [x] Data functions over `lagos_today`, `deal_card`, `pick_card` and the member's own rows
- [x] The card screen: deal on a tap, re-roll to three, hint tap, pick and switch, refusals
- [x] History in a reusable slide-up sheet: past dates, picked title, link or "Not completed"
- [x] v1 picker, stores, pool and content pipeline removed
- [x] Browser checks at phone and desktop widths; fresh-agent review against the twelve rules
- [x] The owner's check on the Vercel preview, on a phone

### 7. Completion · done
spec [0014](../specs/0014-v2-foundation.md) (AC-34 to AC-40)

- [x] `yesterday_open()` and its rule checks, passing on local Postgres
- [x] The link box, share-text cut, done state and edit, refusals
- [x] The lock: unpicked cards folded behind one line and a "Show them" toggle (owner's choice)
- [x] The overnight "Yesterday" section
- [x] Browser checks; fresh-agent review
- [x] The owner runs the SQL in Supabase and checks the preview on a phone

### 8. Streaks · done
spec [0014](../specs/0014-v2-foundation.md) (AC-41 to AC-47)

- [x] `my_streaks()` and its rule checks, passing on local Postgres
- [x] The streak line, its zero and fresh-start wording, read with the cards
- [x] Browser checks; fresh-agent review
- [x] The owner runs the SQL in Supabase and checks the preview on a phone

### 9. Deploy and onboarding · done
spec [0014](../specs/0014-v2-foundation.md) (AC-48 to AC-54)

- [x] v1's leftover deploy file removed; the cleanup SQL and launch steps in `supabase/README.md`
- [x] Fresh-agent review of the whole of v2 before production
- [x] The owner merges `v2` into `main`; production serves v2; Supabase's Site URL points at it
- [x] Every invite and deck loaded (Phase 5)
- [x] v1 deleted from its old host
- [x] On the start day (no trial days), test cards removed and the onboarding message sent
- [x] All four members sign in on production and see a real card on the start day

### 10. Polish · done
spec [0014](../specs/0014-v2-foundation.md) (AC-55 to AC-63)

- [x] Audit of every state at 390px and desktop, light and dark; keyboard path; no sideways scroll
- [x] Bundle budgets and the CSP hash checked by `npm run build:check` inside `npm run verify`
- [x] Security headers in `vercel.json`
- [x] Two tabs signing in for the very first time at once: the migration (the owner runs it; see the last item)
- [x] Hook tests; an icon and manifest for installing it as an app; the greeting by first name
- [x] The owner ran the migration and the rule check, and checked the preview on a phone, sign-in included
- [x] The owner checks the greeting hero on the preview and merges

### 11. Noon deadline · in-progress
spec [0015](../specs/0015-noon-deadline.md) (AC-64 to AC-68)

- [x] `link_deadline()` at noon; the rule check at noon, passing on local Postgres
- [x] The screen's words; a done yesterday not drawn in the morning, unless saved during the visit
- [x] Fresh-agent review: no P0 or P1; its P2 (a save just after midnight vanished) and P3s fixed
- [ ] The owner runs the migration and the rule check in Supabase before 06:00 on 2026-12-02
- [ ] The owner checks the preview on a phone and merges
