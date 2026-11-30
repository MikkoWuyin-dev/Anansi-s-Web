# Anansi's Web v2 — Master Context Document

**Date:** 2026-11-29
**Replaces:** the v1 MCD, kept unchanged at `docs/v1/MCD.md`. Product behaviour lives in `docs/PRD.md`; the overrides and the database rules live in spec 0014.

## 1. Stack

| Layer | Choice | Notes |
|---|---|---|
| App | React 19, strict TypeScript, Vite | A single page; no custom server |
| UI | Dawnform, HeroUI v3, Tailwind v4 | Added in Phase 1b; the app's CSS imports Tailwind, then HeroUI's styles, then Dawnform's stylesheet, then the `anansi` skin |
| State | React state | Screen state only; real data lives in Supabase. Zustand left with the v1 stores in Phase 6 |
| Sign-in | Supabase Auth with Google | Google's client is in Testing mode, which does not keep anyone out (seen 2026-11-30); the invites table is the lock |
| Data | Supabase Postgres | Four tables: invites, members, topics, daily_cards |
| Tests | Vitest, plus a SQL check script (Phase 3) | The script tries each forbidden action and expects a refusal |
| Hosting | Vercel, Hobby plan | Builds from GitHub; every pull request gets a preview |

## 2. Decisions

- **D1. The database enforces every rule.** Constraints, row-level security and database functions, never the browser alone. The browser checks too, but only to explain a refusal.
- **D2. Actions are database functions.** Dealing, re-rolling, picking, switching and completing each run as one all-or-nothing function, so two devices cannot interleave them.
- **D3. Lagos time comes from the database.** A card's date is computed in the `Africa/Lagos` time zone by Postgres, never from the device clock.
- **D4. Work things out instead of storing them.** The deck, the current streak, the longest streak and the re-rolls left are computed from rows each time.
- **D5. Public keys only in the app.** The Supabase URL and publishable key are build settings; the secret key never enters the repository, the app, or an agent's prompt.
- **D6. No backend of our own.** Vercel serves static files; Supabase is the only service the browser talks to besides Google's sign-in page.

## 3. Code map (target at the end of v2)

```
src/app/      the screens: shell, sign-in, daily card, the sheet and History, mode switch
src/state/    the mode choice in localStorage
src/data/     the Supabase client and one function per database action
supabase/     the schema, the rules and the SQL rule check; decks load by script, never from the repo
```

## 4. Data model

| Table | One row means | Key columns |
|---|---|---|
| invites | One email allowed to join | email, niche |
| members | One signed-in friend | user id, display name, niche |
| topics | One topic in one member's deck | owner (the invite's email, so decks load before first sign-in), number in the deck, title, angle |
| daily_cards | One topic shown to one member on one Lagos date | member, date, topic, reveal order, status (offered or picked), video link, completed time |

The schema, the rules and how to run them are in `supabase/README.md`. Members write only through the database functions there, never to a table.

## 5. Design tokens

The palette from the build plan's review: Anansi yellow (#faff00) is the fill of the one primary action, with a black label, and a 1px jet edge in light mode. Jet (#19323c) gives the glass its depth and is the light-mode focus ring. Ink and paper carry text and canvas. Strawberry is danger only, lifted to #c8242a in light mode. Lavender and the Glass skin's own hues are removed. Every pair is measured in the browser in Phase 2. Colours live only in tokens.

## 6. Budgets

Set in Phase 10 (spec 0014, AC-58) from a measured build, with headroom: the app's JavaScript at most 150 kB and its CSS at most 60 kB, each gzipped. The lines live in `scripts/lib/build-check.ts`; `npm run build:check` (part of `npm run verify`) fails above either and prints today's sizes. Most of the JavaScript is `@supabase/supabase-js` and React, and most of the CSS is HeroUI's stylesheet; cutting either is not planned.

## 7. Accessibility

Kept from v1: body text at least 4.5:1, focus visible on every control, the whole flow usable by keyboard, reduced motion fully functional, and touch targets at least 44px on phones.
