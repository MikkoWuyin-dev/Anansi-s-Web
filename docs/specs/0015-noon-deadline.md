# 0015. The noon deadline

**Date**: 2026-12-01
**Status**: In Progress

## Summary

On Day 1 the members said 06:00 the next morning leaves no time to research,
record and edit a video. They asked for 15:00; the owner chose 12:00 noon, to be
revisited if they push back (owner, 2026-12-01). A card dated D can now be
picked, linked or edited until 12:00 Lagos time on D + 1. This changes rule 11
of spec 0014 and the invariant in `AGENTS.md`. Day 1 is included: the deadline
is worked out from the card's date, never stored.

Until noon, yesterday is still open, which used to be only the night. So the
morning screen changes too (owner's choice B): a yesterday that is already done
is not drawn, and the morning looks like the afternoon (the greeting, then
today). A yesterday that is not done still shows above today.

Approved by the owner on 2026-12-01, with a fresh-agent review. Draft: the
project doc claude/noon-deadline-spec-draft.md.

## Acceptance criteria

- [ ] **AC-64**: `supabase/migrations/20261201210000_noon_deadline.sql` replaces `private.link_deadline(card_date)` to return 12:00 Lagos time on the next day. Nothing else in SQL changes: the link and pick lock (rule 11), `yesterday_open()`, the streak's open yesterday and `deal_card()`'s filter all read that one function. Safe to run twice. The owner runs it before 06:00 on 2026-12-02, before the screen change ships, so the screen never promises a noon the database refuses.
- [ ] **AC-65**: `supabase/checks/rules_check.sql` checks noon instead of 06:00 (11:00 UTC), and adds that a link at 07:00 the next day is in time and one at 12:00 is too late. Every row passes on local Postgres, and fails on the two new rows without the migration; then the owner runs it in Supabase and every row is `true`.
- [ ] **AC-66**: The screen says noon: "Still open until noon today.", "You can change the link until noon tomorrow." (today's card), "You can change the link until noon today." (yesterday's), and the refusal "That day has closed. Picks and links close at noon the next day."
- [ ] **AC-67**: The PRD, spec 0014's rule 11, `AGENTS.md`, `supabase/README.md` and `memory.md` say noon.
- [ ] **AC-68**: Until noon, yesterday shows above today only while it is not done (open cards with no link). A yesterday whose link is saved during this visit stays on screen, "Done for yesterday", until the page is reloaded, so Save never makes the card vanish; that memory is in the app's state only, never stored. A done yesterday can still be edited in the database until noon, but the screen no longer offers it once reloaded (the trade the owner accepted).

## Not in scope

15:00; a deadline per member; telling the members in the app (the owner messages them).
