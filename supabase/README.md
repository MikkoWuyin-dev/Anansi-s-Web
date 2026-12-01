# supabase/

The database for v2: the four tables, the twelve rules of spec 0014, row-level security, and the functions members call. Nothing here runs automatically; the owner runs each file by hand in the Supabase SQL editor.

| File | What it is |
|---|---|
| `migrations/20261130090000_v2_schema.sql` | The schema. Run once, as a whole. |
| `migrations/20261130130000_yesterday_open.sql` | Phase 7: `yesterday_open()`, read only: yesterday's date until the link deadline (noon Lagos time since Phase 11), then null. Run once after the schema; safe to run again. |
| `migrations/20261130150000_streaks.sql` | Phase 8: `my_streaks()`, read only: the signed-in member's current and longest streak, worked out each time and never stored. Run once after `yesterday_open.sql`; safe to run again. |
| `migrations/20261130170000_join_race.sql` | Phase 10: `join_challenge()` again, so two tabs signing in for the very first time at once both get the member instead of an error. Changes nothing else. Run once after `streaks.sql`; safe to run again. |
| `migrations/20261201210000_noon_deadline.sql` | Phase 11: the link deadline moves from 06:00 to 12:00 noon the next day (spec 0015). Changes one function; everything that reads it follows. Run once after `join_race.sql`; safe to run again. |
| `checks/rules_check.sql` | Tries every forbidden action as throwaway members, cleans up, and prints one row per check. |

## Running it (Phase 3)

1. Supabase dashboard → your project → **SQL Editor** → **New query**.
2. Paste the whole of `migrations/20261130090000_v2_schema.sql` and press **Run**. Expect "Success. No rows returned". It runs in one transaction: on any error nothing is applied. Running it a second time stops at `relation "invites" already exists` and changes nothing.
3. New query again. Paste the whole of `checks/rules_check.sql` and press **Run**. Expect a table with one row per check: every row's `passed` is `true` and `failures_in_run` is `0`. It removes everything it created, so it is safe to run again whenever the schema changes.
4. If a row says `false`, copy the table into the chat. Don't edit the SQL in the dashboard.

Phase 7 adds one file: paste `migrations/20261130130000_yesterday_open.sql`, run it (expect "Success. No rows returned"), then run `checks/rules_check.sql` again.

Phase 8 adds one file the same way: paste `migrations/20261130150000_streaks.sql`, run it (expect "Success. No rows returned"), then run `checks/rules_check.sql` again.

Phase 10 adds one file the same way: paste `migrations/20261130170000_join_race.sql`, run it (expect "Success. No rows returned"), then run `checks/rules_check.sql` again. Until it runs, the check's row about two tabs joining at the same moment says `false`. It takes effect on production at once (previews and production share this database); members notice nothing.

Phase 11 adds one file the same way: paste `migrations/20261201210000_noon_deadline.sql`, run it (expect "Success. No rows returned"), then run `checks/rules_check.sql` again. Until it runs, two rows say `false`: "the deadline for 1 Dec is 11:00 UTC on 2 Dec" and "a link at 07:00 the next day is in time". It takes effect on production at once, for every card already dealt (Day 1 included); the screen still says 06:00 until the app change ships.

## Before launch (Phase 9)

Run once, on 2026-12-01 with the cut-off `2026-12-01`; kept as the record and for any later round. Cards dated before the challenge's start date are tests, from building and testing the app. On the start day, after 06:00 Lagos (so yesterday's cards can no longer be linked) and before the onboarding message, delete them. Put the start date where it says `YYYY-MM-DD` in both statements; left as it is, the SQL stops with an error and deletes nothing. Delete them so no test link starts a streak or uses up a topic (spec 0014, AC-51). Look first, then delete:

```sql
select m.display_name, c.card_date, c.status, c.video_link, t.title
from public.daily_cards c
join public.members m on m.user_id = c.member_id
join public.topics t on t.id = c.topic_id
where c.card_date < date 'YYYY-MM-DD'
order by m.display_name, c.card_date, c.reveal_order;

begin;
delete from public.daily_cards where card_date < date 'YYYY-MM-DD';
commit;
```

## How it fits together

- **Members never write to a table.** The browser role (`authenticated`) can only read its own rows; `lagos_today()`, `deck_remaining()`, `yesterday_open()` and `my_streaks()` answer questions without changing anything. Every change goes through four functions: `join_challenge()` (first sign-in, rule 1), `deal_card()` (first card and re-rolls), `pick_card(card_id)`, `set_link(card_id, link)`. Refusals are raised as `anansi:<reason>`, so the app can explain them.
- **The shape of the tables holds rules 4 to 7 and 9**, for every writer, the SQL editor included. The card trigger holds rules 8 and 10. Rules 11 and 12 bind members; the owner can still write past dates from the SQL editor, for any correction.
- **Topics belong to an invite**, not to a member row (decided 2026-11-29), so decks can be loaded (Phase 5) before their owner first signs in.
- **A member sees a topic only once it is dealt to them**; `deck_remaining()` gives the count. The rest of the deck stays a surprise (rule 3, narrowed 2026-11-29).
- **Joining needs a confirmed Google account** whose email is invited. Keep the Email provider off in Authentication → Providers anyway.
- **Deleting a sign-in is refused while its member row exists**, so a member's history is never wiped by accident. Remove the member's cards and row first if you ever mean it.
- **Only the owner** adds invites and topics, from the SQL editor or the table editor.
