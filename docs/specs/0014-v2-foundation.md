# 0014. The v2 foundation

**Date**: 2026-11-29
**Status**: Built
**Built**: 2026-12-01 — all ten phases: v2 on production at `https://anansis-web.vercel.app` (PRs #1 to #20), every invite and deck loaded, and the challenge running from its first day, 2026-12-01, with all four members holding a real card.

## Summary

v2 turns Anansi's Web from a public, accountless, local-first ritual into an
invite-only app for a 90-day articulation challenge (2026-12-01 to 2027-02-28;
see the PRD). Each member has a private deck of hand-checked topics in their own niche,
gets one daily card, proves the day with a link to the video they posted, and
sees a current and a longest streak.

The 3D world is removed, the interface becomes glass built on the Dawnform kit,
and the app gains Google sign-in and a Supabase database that enforces the
rules. This spec records the owner's approval to override v1's invariants and
the phases that build v2. The v1 documents are kept unchanged in `docs/v1/`.

## Owner decisions (approved 2026-11-29)

v1's `AGENTS.md` listed these as invariants needing owner approval. The owner
approved each override:

| # | v1 invariant | v2 rule |
|---|---|---|
| 1 | No accounts, no backend | Google sign-in through Supabase Auth; Supabase Postgres holds members, decks and cards |
| 2 | No streaks | A current streak and a longest streak, worked out from completions, never stored |
| 3 | Religion is an excluded topic | Each member's deck follows their niche; one deck is about faith |
| 4 | The third story is fixed for the day | Up to three cards a day (the first plus two re-rolls); the member picks any revealed card and may switch until a link is pasted |
| 5 | One shared pool, invisible serendipity | A private deck per member; each topic belongs to exactly one member; serendipity is dropped |
| 6 | Reveal a title only | The title shows first; the topic's angle stays behind a "hint" tap |
| 7 | The 3D world | Removed with its libraries; the DOM is the whole product |

Unchanged from v1: AI-proposed topics ship only after human review; reduced
motion is fully functional; colours come from tokens; the mode has one
authority, `<html data-mode>`, resolved from the phone's setting with a manual
switch as an override.

## Rules the database enforces

From the design doc of 2026-11-05. They live in the database because it is the
one place every device shares; the app checks them only to explain a refusal.

1. Only an email on the invite list can become a member.
2. A member reads and writes only their own member row and their own cards.
3. A member reads only their own deck, and only the topics already dealt to them (narrowed by the owner on 2026-11-29, so the deck stays a surprise); only the owner adds or changes topics.
4. Each topic has exactly one owner.
5. At most 3 cards per member per Lagos date.
6. At most 1 picked card per member per Lagos date.
7. The same topic never appears twice on one member's date.
8. A card is dealt only from the member's own uncompleted topics.
9. A video link is set only on a picked card.
10. Once a card has a link, that day's pick cannot be switched.
11. A link is set or edited only until 12:00 noon Lagos time on the day after the card's date (06:00 until 2026-12-01; spec 0015).
12. Card dates are set by the database in Lagos time, never by the device clock.

Streaks: consecutive Lagos dates with a completed card, counted back from today
(or from yesterday while today is still open). No rest days.

## Phases

The build order, estimates and done-when lines live in `docs/BUILD_ROADMAP.md`.
Hosting is Vercel at `https://anansis-web.vercel.app`; `vercel.json` sends every
path to the app, with the security headers of Phase 10.

## Acceptance criteria for Phase 1 (this branch's first pull request)

- **AC-1**: The 3D world, its libraries and its tests are gone, and nothing in `src/` imports them.
- **AC-2**: React 19, with the v1 ritual still working on the DOM alone until Phase 6 replaces it.
- **AC-3**: The static host's Worker entry is gone and `vercel.json` routes every path to the app.
- **AC-4**: `AGENTS.md`, the PRD, the MCD, the roadmap, the scope and `memory.md` describe v2, and `npm run verify` passes.
- **AC-5**: Tailwind v4, HeroUI v3 and Dawnform are installed and a glass page renders in light and dark. Dawnform comes from the public npm registry (0.2.2 onward), so no install token is needed. `data-theme` and the `dark` class mirror `data-mode` for Dawnform and HeroUI; `data-mode` stays the one authority.

Phase 1 status: AC-1 to AC-5 met on 2026-11-29 (`npm run verify`, plus a browser check at 390px in both modes).

## Acceptance criteria for Phase 2 (palette and glass shell)

- **AC-6**: `<html data-skin="anansi">` maps Dawnform's semantic tokens (background, foreground, accent, surface, border, muted, danger, focus) onto the trimmed palette in `docs/MCD.md` §5. The rule lives in the app's `src/app/styles.css`; no Dawnform file is edited.
- **AC-7**: The canvas is ink or paper with one soft jet bloom. Glass (a white veil, 18px blur, hairline edge) is used only on the card and sheets: the story card and the history panel until Phase 6 brings the kit's card.
- **AC-8**: A header holds the wordmark, the mode switch and History. The mode follows the phone until the switch overrides it. Focus rings, text selection and scrollbars take the palette; yellow fills only the one primary action, and is the focus ring in dark mode only.
- **AC-9**: Every palette pair is measured in the browser in both modes, and a full critique of the shell has no P0 or P1 open.

Phase 2 replaces two v1 decisions: lavender (spec 0006's focus ring and link label, spec 0007's moon) and the yellow sun glyph are gone; both glyphs are drawn in ink. A heading that receives focus in code (the story title, the history heading) shows a quiet dim marker instead of the control ring, so a reveal never puts a second yellow beside the action.

Phase 2 status: AC-6 to AC-9 met on 2026-11-29 (`npm run verify`; palette pairs measured at 390px in both modes, from tokens and from rendered pixels; critique by two isolated reviewers, its P1s fixed). Impeccable's detector did not run, because the environment refused its launcher; the browser evidence was gathered with Playwright instead.

## Acceptance criteria for Phase 3 (database and rules)

- **AC-10**: `supabase/migrations/20261130090000_v2_schema.sql` creates the four tables of `docs/MCD.md` §4 with row-level security on each. A topic's owner is its invite (decided 2026-11-29), so decks can load before their owner first signs in.
- **AC-11**: Each of the twelve rules above is held by the database: by a constraint or the card trigger for every writer, or, for rules 11 and 12, for every write made for a signed-in member. Members change nothing directly; they call `join_challenge`, `deal_card`, `pick_card` and `set_link`.
- **AC-12**: A pasted link can be edited until 06:00 Lagos time the next day but never removed, and must be a web address (`http(s)://`) so it can never carry a script (decided 2026-11-29).
- **AC-13**: Joining needs a confirmed Google account whose email is invited; deleting a sign-in is refused while its member row exists, so no history is erased by accident (decided 2026-11-29).
- **AC-14**: `supabase/checks/rules_check.sql` tries every forbidden action as throwaway members, leaves nothing behind, and reports every check passed on the live Supabase project.
- **AC-15**: A fresh reviewer agent checks the schema against the twelve rules, and its findings are fixed or recorded.

Phase 3 status: AC-10 to AC-13 and AC-15 met on 2026-11-29 against a local Postgres 16 with a stand-in for Supabase's auth schema and default grants; the check passes there, and deliberately broken copies of the schema fail it. The fresh reviewer found one critical bug (members could not read the Lagos date) and an overnight path to an unusable card; both are fixed and checked. The check cannot exercise two devices at once: the per-member lock was proved by the reviewer with two live sessions. AC-14 met on 2026-11-29: the owner ran the migration and then the check in the Supabase SQL editor, and every check row passed.

## Acceptance criteria for Phase 4 (sign-in and invite gate)

- **AC-16**: The app talks to Supabase through one client in `src/data/`, built from the two public build settings `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. A missing setting, a non-https address or a key that starts `sb_secret_` gives a "sign-in isn't set up" screen that names the failed check (never a value), never a crash or a request.
- **AC-17**: Sign-in is Google only, through Supabase Auth's redirect with the PKCE code flow, and returns to the same site it started from (production or a preview). Leaving Google without signing in comes back to the sign-in screen with a line saying it didn't finish.
- **AC-18**: After sign-in the app calls `join_challenge()` and draws the ritual only when it returns a member row. Each refusal has its own kind screen: not invited (names the email, offers another account or sign-out), Google only, and can't reach the challenge (offers a retry). The browser decides nothing; it only explains what the database said.
- **AC-19**: A member sees who is signed in and a sign-out button under the ritual. Signing out ends the session on this device only.
- **AC-20**: On the Vercel preview, an invited Gmail gets in and an uninvited one is refused, checked by the owner. Met on 2026-11-30: the invited Gmail got in; a test-user Gmail with no invite and a Gmail that is not a Google test user both saw "You're not on the list". Google's Testing mode did not stop the non-test user, so the invites table is the lock that holds.

The session is Supabase's own, saved in `localStorage` under its `sb-` key in its own shape. It is the library's record, not one of the app's `anansi:v1:*` stores, so the versioned-shape rule does not apply to it.

## Acceptance criteria for Phase 5 (load the decks)

- [x] **AC-21**: Each member's deck in Supabase holds exactly the topics approved in the "Anansi's Web Topic Decks" doc, under the number shown there, with Cut topics left out. Reviewer notes in an angle (such as "Check claim.") stay, as plain text, because they tell the member the claim is disputed.
- [x] **AC-22**: A deck loads from one SQL script run by the owner in the SQL editor. The script finds its owner from the invite's niche, so no email is typed into it; it changes nothing when that invite is missing or the deck is already loaded.
- [x] **AC-23**: Deck content never enters this repository, which is public: the scripts are handed to the owner directly, so no member can read their deck ahead of the deal (rule 3).

Met on 2026-11-30: the owner ran all four deck scripts (Michael's, Gabriel's, Peace's and Gift's) in the SQL editor once each invite existed.

## Acceptance criteria for Phase 6 (daily card)

Approved by the owner on 2026-11-30. The database functions already exist (Phase 3); this phase is the client. The overnight case (yesterday's open card between 00:00 and 06:00, PRD §5) belongs to Phase 7 with the link box.

- [x] **AC-24**: Opening the app never deals. It reads the Lagos date from `lagos_today()` and today's cards from the member's own rows. With no cards it shows one yellow "Get today's topic" button, and only that tap calls `deal_card()`. A refresh, a second tab or reopening shows the same cards.
- [x] **AC-25**: Re-roll shows while the member has fewer than 3 cards today; every revealed card stays on screen in its dealt order. At 3 cards the re-roll goes and a line says that is all for today. When another device dealt the last card, the database's `no_cards_left` refusal is explained and today's cards are read again; two devices never end above 3.
- [x] **AC-26**: Each card shows its title. Its angle sits behind a "Hint" toggle (a button with `aria-expanded`, keyboard and screen reader reachable). Whether a hint is open is not saved.
- [x] **AC-27**: Any revealed card can be picked through `pick_card`, and the picked card is marked; the others offer a switch. One short line says cards that are not completed go back into the deck. Phase 7 adds the link and the lock.
- [x] **AC-28**: Each refusal from dealing or picking (`no_cards_left`, `deck_empty`, `no_such_card`, `topic_used`, `pick_locked`, `window_closed`, `not_a_member`) gets one plain sentence, and the cards are read again. A failure to reach the database offers "Try again".
- [x] **AC-29**: When the page regains focus or becomes visible, the app asks `lagos_today()` again and reads the cards again if the date changed. Nothing on screen is decided by the device clock.
- [x] **AC-30**: History lists the member's past Lagos dates that have cards, newest first, read from their own rows. Each date shows the picked card's title (or that none was picked) and its link, opening in a new tab, or "Not completed". Cards seen but not picked are not listed; angles are not shown. An empty History says so in one line. v1's search, filters and count are removed.
- [x] **AC-31**: One reusable sheet holds History: it slides up from the bottom on a phone and sits as a side panel on a wide screen. Focus moves to its heading on open; Escape or Close shuts it and returns focus to the History button. With reduced motion it appears without moving.
- [x] **AC-32**: The v1 client-side picker and public pool are removed: src/engine/, the journey stores in `src/state/` (the mode choice stays), src/content/, content/, the content scripts and `content:*` npm scripts (so `npm run verify` no longer runs `content:check`, approved 2026-11-30), v1's ritual, history and hidden-word code, and Zustand. Specs whose code goes are marked Superseded.
- [x] **AC-33**: Unit tests cover the data functions and the card screen's state. Browser checks against an intercepted fake Supabase, at phone and desktop widths in light and dark, show that a refresh never calls `deal_card` and that a refused fourth card is explained. A fresh reviewer agent checks the phase against the twelve rules above before the pull request opens.

Met on 2026-11-30 in Chromium against an intercepted fake Supabase (phone 390px and desktop 1280px, light and dark, reduced motion): no `deal_card` call on open, refresh, focus, a day change or a second device; a refused fourth card explained; History's rows; the sheet's focus on open and its return after Close, a tap outside and Escape. The fresh review found one P0 (focus not returned after Close on Safari, which does not focus a tapped button), fixed before the pull request. The owner's check on the Vercel preview, on a phone and against the real Supabase, passed the same day. Not seen: real Safari. Not automated: the hook `src/app/useDailyCards.ts` has no unit test (the repo has no DOM test library; adding one needs approval).

## Acceptance criteria for Phase 7 (completion)

Approved by the owner on 2026-11-30, with a fresh-agent review. The database already holds the rules (`set_link()`, the card trigger); this phase is the screen and one read-only function, `yesterday_open()`, in `supabase/migrations/20261130130000_yesterday_open.sql`.

- [x] **AC-34**: Today's picked card with no link shows a labelled "Your video link" field (a URL field) and the yellow "Save link" button, the screen's one yellow. Saving calls `set_link()`.
- [x] **AC-35**: Pasted share text ("Check out my video! https://...") is cut to its first web address, shown in the field before saving. Text that arrives without a paste event (a keyboard's clipboard chip) is cut on the first tap of Save and saved on the second.
- [x] **AC-36**: After a save the card says "Done for today", links "Watch the video" (new tab), and offers a quiet "Edit link"; editing reopens the field filled in, with "Save" and "Cancel". There is no remove control (`link_permanent`). One fixed line says the link can be changed until 06:00 the next morning.
- [x] **AC-37**: Once a link is saved, the pick and re-roll controls go (rule 10). The unpicked cards fold behind one line ("The other 2 cards went back into your deck.") and a "Show them" toggle (`aria-expanded`) that opens them in place, dimmed and without buttons (owner, 2026-11-30, chosen over keeping them on screen or folding them for good).
- [x] **AC-38**: (Noon since spec 0015, which also hides a done yesterday.) From 00:00 to 06:00 Lagos time `yesterday_open()` returns yesterday's date (after 06:00, null). While it does, yesterday's cards, if any, show in a "Yesterday" section above today's, where they can be picked, switched, linked and edited; never re-rolled. The section goes when the page next comes into view after 06:00. The date comes from the database, never the device clock; the function returns a date rather than true or false so it can never be paired with a "today" read on the other side of midnight.
- [x] **AC-39**: Each link refusal (`link_blank`, `link_too_long`, `link_not_web`, `not_picked`, `window_closed`, `link_permanent`) gets one plain sentence, and the cards are read again. The same three shape rules as `set_link()` are checked before sending, so a typing slip is explained at once; the database still decides. (The browser's check is never looser than the database's: it counts characters the same way, and treats a non-breaking space as a space where Postgres might not.)
- [x] **AC-40**: Unit tests cover the link rules, the share-text cut and the overnight view; browser checks against an intercepted fake Supabase at phone and desktop widths, light and dark, cover save, edit, the lock, the overnight section appearing and going, and each refusal. `yesterday_open()` is in the SQL rule check and passes on local Postgres. Done when a link after 06:00 the next day is refused, in the SQL check and on screen; then the owner checks the preview on a phone.

Met on 2026-11-30. The owner ran `yesterday_open.sql` and the rule check in Supabase (every row true) and checked the preview on a phone the same day. `yesterday_open()` passes the SQL rule check on local Postgres (83 of 83, run fresh and over an earlier draft, each twice; 06:00 Lagos is 05:00 UTC on both sides). In Chromium against an intercepted fake Supabase at phone and desktop widths, light and dark, reduced motion: save, edit and cancel with focus, the share-text cut by paste and by a keyboard chip, the lock and the fold with its toggle, the overnight section appearing and going, each refusal, a save after 06:00 refused on screen, a failed or late background read never overwriting the screen. Fresh review: PASS (two P1s from re-reading on every return to the page, fixed; re-check PASS). Not seen by the agent: real Android or iOS paste, real Safari.

## Acceptance criteria for Phase 8 (streaks)

Approved by the owner on 2026-11-30, with a fresh-agent review. Missed days: option B of three shown as screenshots (silent, a fresh-start line, naming the missed day). The streaks are counted in the database, in `supabase/migrations/20261130150000_streaks.sql`, and never stored (D4).

The rule, made exact: counting back from today, a date with a link adds one; a date that is still open with no link (today always; yesterday until the deadline, noon since spec 0015, as `yesterday_open()`) is skipped, neither adding nor breaking; the first closed date with no link ends the count. The longest streak is the longest run of back-to-back linked dates, or the current streak when that is longer (it can be, while an open day sits inside it). So in one case the longest can go down at 06:00: linked 7, 8 and 10 Dec, the 9th still open at 02:00 on the 10th, shows 3 and 3; after 06:00 it shows 1 and 2 (owner, 2026-11-30, rather than storing a best). Otherwise a missed date resets the current streak and the longest stays (PRD).

- [x] **AC-41**: `private.streak_counts(done, today, open_yesterday)` gives `(current_streak, longest_streak)` with no table reads, so hand-made dates can test it. `public.my_streaks()` gives the signed-in member's own, from their linked cards, `private.lagos_today()` and `yesterday_open()`; it refuses anyone who has not joined (`not_a_member`). Security definer, granted to `authenticated` only; the private function to nobody. Read only; safe to run again.
- [x] **AC-42**: The rule above. No rest days. Every linked date counts, whether linked in the app or backfilled from the SQL editor (Phase 9).
- [x] **AC-43**: `supabase/checks/rules_check.sql` checks the hand-made cases (no links; one; three; today still open; yesterday open at 02:00 and closed after 06:00; an open day inside a run, before and after 06:00; several runs; an old run only; a date twice; a date after today; a gap across a month end), that two members each get only their own count, and that a non-member and a signed-out visitor are refused.
- [x] **AC-44**: The daily card screen shows one quiet line at the top, above the hero or the cards: "Streak 5 days · Best 7" ("1 day" when one). Dim text, no colour, no animation, never the yellow; not in History. A screen reader hears one sentence ("Current streak 5 days, best 7 days.").
- [x] **AC-45**: With no links ever: "Your streak starts with your first link." After a break: "Streak 0 · Best 5" and a second line, "Fresh start: today's link makes it 1." The missed day itself is never named, here or in History.
- [x] **AC-46**: `my_streaks()` is read with the cards, started alongside so it adds no wait: on open, whenever the page comes back into view, and after every action, so a saved link moves the number at once. It never deals. If it fails the line is left out and the cards still work; a late read never overwrites a newer one.
- [x] **AC-47**: Unit tests cover the data function and the line's wording (none, one, many, after a break, unreadable). Browser checks against an intercepted fake Supabase at phone and desktop widths, light and dark, cover each wording, the number rising after a save, and the line going on a failed read. `ui-registry.md` is updated. Done when hand-made test dates give the right numbers, in the SQL check; then the owner runs the SQL in Supabase and checks the preview on a phone.

Met on 2026-11-30. The owner ran `streaks.sql` and the rule check in Supabase (every row true) and checked the preview on a phone the same day (PR #13). Before the pull request: the SQL rule check passes on local Postgres 16, run twice with the migration applied twice. In Chromium against an intercepted fake Supabase (phone 390px and desktop 1280px, light and dark): each wording, the number rising from 2 to 3 the moment a link is saved, a second read on return to the page, the line going on a failed read with the cards still shown, one yellow, no sideways scroll, no `deal_card` call. A fresh reviewer agent passed it (no P0 or P1); its three P2s were fixed. Not seen by the agent: real Safari.

## Acceptance criteria for Phase 9 (deploy and onboard)

Approved by the owner on 2026-11-30, with a fresh-agent review. The owner chose to run the challenge in the app from its first day rather than deal the first days by hand and backfill them, so this phase has no launch gate and no backfill. Production is `https://anansis-web.vercel.app`, the address Vercel already gives the project.

- [x] **AC-48**: Production. One pull request merges `v2` into `main` (a clean merge: `main` is an ancestor of `v2`), merged by the owner; Vercel's production deployment then serves v2. In Supabase, the Site URL is the production address and the Redirect URLs include it (and keep the preview wildcard). Production's build settings are the URL and publishable key only. Met on 2026-11-30 (PR #16): the owner set the Site URL and Redirect URLs, and on production an invited Gmail got in and an uninvited one was told it is not on the list.
- [x] **AC-49**: A fresh reviewer agent checks the whole of v2 against `main` before the merge for launch blockers: secrets in the tree or history, database exposure to the browser roles, the sign-in flow on the production address, what the static host serves, and v1 leftovers. No P0 or P1 left open. Met on 2026-11-30: no P0; its P1s are the owner's launch steps below (send the address only after the cleanup, check the production settings with one invited and one uninvited sign-in, load every invite and deck). Its P2s: `.env` files are now ignored; security headers and a first-sign-in race on two tabs at once go to Phase 10.
- [x] **AC-50**: Every invite and deck is loaded (Phase 5): Peace's and Gift's invites, then their deck scripts. Met on 2026-11-30.
- [x] **AC-51**: Cards dated before the start date (2026-12-01) are test cards, from building and testing the app. There were no trial days: on the evening of 2026-11-30 the owner set the start back to Dec 1 because every member wanted to begin at once. The owner deletes them with the cleanup in `supabase/README.md` after the last test and before the onboarding message, so no test link starts a streak or uses up a topic. Met on 2026-12-01: the owner ran the cleanup after 06:00 Lagos with the cut-off `2026-12-01`, and the look-first query then returned no rows.
- [x] **AC-52**: v1 is deleted from `anansis-web.pxxl.click`. Its last deploy file, sites.manifest.json, leaves the repository (spec 0013 is already Superseded). Met on 2026-11-30.
- [x] **AC-53**: One onboarding message for the group, drafted by the agent and sent by the owner: the address; sign in with the Gmail you gave; Google may call the app unverified; one topic a day, up to two re-rolls; paste your video link by 06:00 the next morning; the streak. Met on 2026-12-01, with two deviations: the owner sent it as three emails, not one group message; and Google showed no "unverified" warning, so the emails explain instead that the sign-in screen names the Supabase address, not Anansi's Web.
- [x] **AC-54**: Done when all four members sign in on production and see a real card on the start day. Then the roadmap, scope, this spec and `memory.md` say so. Met on 2026-12-01: Michael, Gabriel, Peace and Gift each have a real card, with nothing broken or confusing reported (the owner's report).

## Acceptance criteria for Phase 10 (polish)

Approved by the owner on 2026-11-30 as recommended (draft: the project doc claude/phase-10-spec-draft.md), with AC-63 added the same day. The empty, loading and error states already existed, so this phase checks and fixes them rather than building new screens.

- [x] **AC-55**: Every state checked at 390px and 1280px, light and dark, against an intercepted fake Supabase served with the `vercel.json` headers: the gate (signed out, not invited, Google only, unreachable), the card screen (loading, failed, empty first day, empty with a streak, two cards, three with one picked, done and folded, yesterday open, streak broken, deck empty, a long title and link, no first name) and History (list, empty). Findings: P0 none. P1 one, fixed: picking a card by keyboard dropped focus to the page, because the button is disabled while the pick is out; focus now returns to it. P2: after "deck empty" the yellow deal button stays live, and pressing it repeats the same refusal (left: a deck runs out only if the challenge outlasts it). P3: Escape in the link field does not cancel an edit (the Cancel button does); the manifest's theme colour is the dark canvas in light mode too.
- [x] **AC-56**: The daily flow by keyboard only, in Chromium: deal (focus on the new title), Hint by Space, re-roll (focus on the new title), pick (focus stays on it), type and save a link with Enter (focus on "Edit link"), edit and cancel (focus back on "Edit link"), mode switch by Space, History opens with focus on its heading and Escape returns focus to the History button, "Show them" and "Hide them". A visible ring on every stop. Leaving the open sheet with Tab reaches the browser's own controls, as a native modal dialog does. The flow also completes with reduced motion.
- [x] **AC-57**: At 390px no state scrolls sideways, every control measures at least 44px, and a long title and a long unbroken link wrap.
- [x] **AC-58**: Budgets in MCD §6: JavaScript at most 150 kB and CSS at most 60 kB, gzipped. `npm run build:check`, inside `npm run verify`, fails above either.
- [x] **AC-59**: `vercel.json` sends, for every path: a Content-Security-Policy (`default-src 'self'`; scripts from the app and the pre-paint script by its SHA-256 hash; styles from the app only, as no inline style was found in any flow; images from the app and `data:`; fonts from the app; connections to the app and the Supabase project; the manifest from the app; `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`, `object-src 'none'`), `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Content-Type-Options: nosniff` and a `Permissions-Policy` refusing camera, microphone and location. `npm run build:check` fails if any inline script in the built page is not allowed by the policy. Checked in Chromium with the headers served locally: no violation in any state, on a desktop, an iPhone-sized and an Android-sized page; a policy with a wrong hash was caught. Google sign-in redirects the whole page, so it needs no entry, but it is proven only on the preview.
- [x] **AC-60**: `supabase/migrations/20261130170000_join_race.sql`: `join_challenge()` inserts with `on conflict do nothing` (no target: the clash can be on the user id or on the email, both unique) and reads the member back, so a second tab joining at the same moment gets the member; if the clash was another account's row, it refuses with `not_invited` rather than returning nothing. On local Postgres 16, 300 pairs of concurrent first joins: before, 29 failed (on `members_email_key`); after, none; a second account with the same email is refused; the migration ran twice, grants unchanged. The fresh reviewer found that a first draft targeting only the user id narrowed the race without closing it. `rules_check.sql` gains a row that checks the guard is in the function's source (it can't play two sessions), and passes on local Postgres.
- [x] **AC-61**: `useDailyCards` is tested with `jsdom` and `@testing-library/react` (development only; owner, 2026-11-30): opening, returning to the page and "Try again" never call `deal_card`; a deal tap deals once; a late read never draws over a newer one; a failed background read keeps the screen; a failed read the member asked for shows the failure. Each test was seen to fail with the rule it guards broken.
- [x] **AC-62**: `public/manifest.webmanifest` (standalone, named, dark canvas) and PNG icons (180 for iPhones, 192 and 512, and a maskable 512) from the existing mark. No service worker and no offline mode (owner, 2026-11-30). Chrome on Android installs from its menu without a service worker; its automatic install prompt still needs one, so the onboarding message gives the steps.
- [x] **AC-63**: The start of the day greets the member by name. On the screen before the day's first card (no cards yet, no open yesterday), the hero is the greeting: one of "Hey there", "Welcome back", "Good to see you", "Hello", "Hi", "Let's go", "Ready when you are", then ", Name!", with "What will you explain today?" beneath it in dim and the deal button next, so the welcome adds no tap. Once the day has cards, there is no greeting. The Lagos date from the database picks the opening, so it holds all day and changes the next. The name is the first word of the Google account's name; when the database fell back to the email's local part, the question stays the hero. While the day loads or fails to load, the question is the hero. Owner, 2026-11-30: of a quiet line, a separate welcome screen with a "Let's go" tap, and this, shown as screenshots, he chose this, with no line once cards are showing.
- [x] Done when the audit has no open P0 or P1, `npm run verify` passes, a fresh reviewer agent passes it (2026-11-30: pass with fixes; its P1, P2 and three P3s fixed, see the pull request), the owner runs the migration and the rule check in Supabase, and checks the preview on a phone, signing in included.

The owner ran the migration and the rule check in Supabase (every row as expected) and checked the preview on a phone, signing in included, on 2026-11-30, before the greeting moved into the hero, then checked the greeting on the new preview and merged PR #18 the same day. Met on 2026-11-30. Not seen by the agent: real Safari or an iPhone (WebKit is not installed), a real Android install, and the race on Supabase itself.
