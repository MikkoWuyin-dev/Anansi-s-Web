-- Anansi's Web v2: the link deadline moves from 06:00 to 12:00 noon
-- (spec 0014, AC-64; owner, 2026-12-01).
--
-- The members found 06:00 too early to research, record and edit a video, so
-- a card dated D can now be picked, linked or edited until 12:00 Lagos time
-- on D + 1. Every rule reads this one function: the link and pick lock
-- (rule 11), yesterday_open(), the streak's "yesterday still open" case and
-- deal_card()'s filter for yesterday's unpicked topics. The deadline is
-- worked out from the card's date, never stored, so cards already dealt
-- (Day 1 included) get noon as soon as this runs.
--
-- Run once, after 20261130170000_join_race.sql, before 06:00 on 2026-12-02.
-- Running it again is safe: it replaces the function with the same one.

begin;

create or replace function private.link_deadline(card_date date)
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select ((card_date + 1) + time '12:00') at time zone 'Africa/Lagos'
$$;

commit;
