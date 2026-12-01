-- Anansi's Web v2: the rule check (spec 0014, roadmap Phase 3).
--
-- Paste the whole file into the Supabase SQL editor and run it. It creates
-- throwaway people (five invited, one not), plays them as signed-in members,
-- tries every action the twelve rules forbid and a few they allow, deletes
-- everything it made, and ends with one table: a row per check, `passed`
-- true or false. It first clears anything an earlier, interrupted run left
-- behind, so it is safe to run again at any time.
--
-- Run it after the schema migration and again after any change to it.
-- Done when every row says passed = true.

-- ---------------------------------------------------------------------------
-- Harness
-- ---------------------------------------------------------------------------

-- Leftovers from an interrupted run (every throwaway email ends in
-- @example.invalid, so nothing real is touched).
delete from public.daily_cards
where member_id in (select user_id from public.members where email like 'anansi-check-%@example.invalid');
delete from public.members where email like 'anansi-check-%@example.invalid';
delete from public.topics where owner_email like 'anansi-check-%@example.invalid';
delete from public.invites where email like 'anansi-check-%@example.invalid';
delete from auth.users where email like 'anansi-check-%@example.invalid';

create temp table if not exists check_results (
  n serial primary key,
  rule text not null,
  check_name text not null,
  expected text not null,
  outcome text not null,
  passed boolean not null
);
truncate check_results restart identity;

-- Named values (card ids, dates) the checks refer to as {name}.
create temp table if not exists check_ids (name text primary key, val text not null);
truncate check_ids;

create or replace function pg_temp.fill(stmt text) returns text language plpgsql as $$
declare r record;
begin
  for r in select name, val from check_ids loop
    stmt := replace(stmt, '{' || r.name || '}', r.val);
  end loop;
  return stmt;
end $$;

create or replace function pg_temp.remember(label text, query text) returns void language plpgsql as $$
declare v text;
begin
  execute pg_temp.fill(query) into v;
  insert into check_ids as k values (label, coalesce(v, 'NULL')) on conflict on constraint check_ids_pkey do update set val = excluded.val;
end $$;

-- Run stmt as `who` (a member's user id; null = signed-out visitor; the text
-- 'owner' = the SQL editor itself). expect is 'ok' or 'refused'; reason, when
-- given, must appear in the refusal's message.
create or replace function pg_temp.check(
  rule text, check_name text, who text, stmt text, expect text, reason text default null
) returns void language plpgsql as $$
declare
  ok boolean;
  err text := '';
begin
  stmt := pg_temp.fill(stmt);
  who := pg_temp.fill(who);
  reason := pg_temp.fill(reason);
  if who is distinct from 'owner' then
    perform set_config('request.jwt.claims',
      case when who is null then '' else json_build_object('sub', who, 'role', 'authenticated')::text end, true);
    perform set_config('role', case when who is null then 'anon' else 'authenticated' end, true);
  end if;
  begin
    execute stmt;
    ok := true;
  exception when others then
    ok := false;
    err := sqlerrm;
  end;
  reset role;
  perform set_config('request.jwt.claims', '', true);
  insert into check_results (rule, check_name, expected, outcome, passed)
  values (
    rule, check_name,
    expect || coalesce(' (' || reason || ')', ''),
    case when ok then 'ok' else 'refused: ' || err end,
    case
      when expect = 'ok' then ok
      else not ok and (reason is null or position(reason in err) > 0)
    end
  );
end $$;

-- Count rows as `who` and compare.
create or replace function pg_temp.count_is(
  rule text, check_name text, who text, query text, expected bigint
) returns void language plpgsql as $$
declare
  got bigint;
  err text;
begin
  query := pg_temp.fill(query);
  who := pg_temp.fill(who);
  if who is distinct from 'owner' then
    perform set_config('request.jwt.claims',
      case when who is null then '' else json_build_object('sub', who, 'role', 'authenticated')::text end, true);
    perform set_config('role', case when who is null then 'anon' else 'authenticated' end, true);
  end if;
  begin
    execute 'select count(*) from (' || query || ') q' into got;
  exception when others then
    err := sqlerrm;
  end;
  reset role;
  perform set_config('request.jwt.claims', '', true);
  insert into check_results (rule, check_name, expected, outcome, passed)
  values (rule, check_name, expected::text || ' rows',
          coalesce(got::text || ' rows', 'refused: ' || err), got is not distinct from expected);
end $$;

-- ---------------------------------------------------------------------------
-- Throwaway people and decks
-- A, B and D are invited Google accounts; C is a Google account with no
-- invite; E is invited but unconfirmed; F is invited but signed up by email.
-- ---------------------------------------------------------------------------

insert into check_ids values
  ('A', 'a0000000-0000-4000-8000-00000000c0a1'),
  ('B', 'b0000000-0000-4000-8000-00000000c0b2'),
  ('C', 'c0000000-0000-4000-8000-00000000c0c3'),
  ('D', 'd0000000-0000-4000-8000-00000000c0d4'),
  ('E', 'e0000000-0000-4000-8000-00000000c0e5'),
  ('F', 'f0000000-0000-4000-8000-00000000c0f6'),
  ('today', (select public.lagos_today())::text);

insert into auth.users (id, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data) values
  ('a0000000-0000-4000-8000-00000000c0a1', 'anansi-check-a@example.invalid', now(),
   '{"provider":"google","providers":["google"]}', '{"full_name":"Check A"}'),
  ('b0000000-0000-4000-8000-00000000c0b2', 'anansi-check-b@example.invalid', now(),
   '{"provider":"google","providers":["google"]}', '{}'),
  ('c0000000-0000-4000-8000-00000000c0c3', 'anansi-check-c@example.invalid', now(),
   '{"provider":"google","providers":["google"]}', '{}'),
  ('d0000000-0000-4000-8000-00000000c0d4', 'anansi-check-d@example.invalid', now(),
   '{"provider":"google","providers":["google"]}', '{}'),
  ('e0000000-0000-4000-8000-00000000c0e5', 'anansi-check-e@example.invalid', null,
   '{"provider":"google","providers":["google"]}', '{}'),
  ('f0000000-0000-4000-8000-00000000c0f6', 'anansi-check-f@example.invalid', now(),
   '{"provider":"email","providers":["email"]}', '{}');

insert into public.invites (email, niche) values
  ('anansi-check-a@example.invalid', 'Check niche A'),
  ('anansi-check-b@example.invalid', 'Check niche B'),
  ('anansi-check-d@example.invalid', 'Check niche D'),
  ('anansi-check-e@example.invalid', 'Check niche E'),
  ('anansi-check-f@example.invalid', 'Check niche F');

insert into public.topics (owner_email, number, title, angle) values
  ('anansi-check-a@example.invalid', 1, 'Anansi check topic A1', 'angle'),
  ('anansi-check-a@example.invalid', 2, 'Anansi check topic A2', 'angle'),
  ('anansi-check-a@example.invalid', 3, 'Anansi check topic A3', 'angle'),
  ('anansi-check-a@example.invalid', 4, 'Anansi check topic A4', 'angle'),
  ('anansi-check-a@example.invalid', 5, 'Anansi check topic A5', 'angle'),
  ('anansi-check-a@example.invalid', 6, 'Anansi check topic A6', 'angle'),
  ('anansi-check-a@example.invalid', 7, 'Anansi check topic A7', 'angle'),
  ('anansi-check-b@example.invalid', 1, 'Anansi check topic B1', 'angle'),
  ('anansi-check-b@example.invalid', 2, 'Anansi check topic B2', 'angle'),
  ('anansi-check-d@example.invalid', 1, 'Anansi check topic D1', 'angle');

select pg_temp.remember('tA' || n, format(
  $q$select id::text from public.topics where title = 'Anansi check topic A%s'$q$, n))
from generate_series(1, 4) n;
select pg_temp.remember('tB1', $q$select id::text from public.topics where title = 'Anansi check topic B1'$q$);
select pg_temp.remember('tD1', $q$select id::text from public.topics where title = 'Anansi check topic D1'$q$);

-- ---------------------------------------------------------------------------
-- Rule 1: only an email on the invite list can become a member.
-- ---------------------------------------------------------------------------

select pg_temp.check('1', 'an uninvited account cannot join', '{C}',
  'select public.join_challenge()', 'refused', 'anansi:not_invited');
select pg_temp.check('1', 'an invited but unconfirmed account cannot join', '{E}',
  'select public.join_challenge()', 'refused', 'anansi:google_only');
select pg_temp.check('1', 'an invited email signed up without Google cannot join', '{F}',
  'select public.join_challenge()', 'refused', 'anansi:google_only');
select pg_temp.check('1', 'an invited account joins', '{A}',
  'select public.join_challenge()', 'ok');
select pg_temp.check('1', 'a second invited account joins', '{B}',
  'select public.join_challenge()', 'ok');
select pg_temp.check('1', 'joining again is harmless', '{A}',
  'select public.join_challenge()', 'ok');
-- Two tabs joining at the same moment needs two sessions, so it can't be
-- played here; this row only checks the guard is in the function's source
-- (AC-60). The race itself was played on local Postgres.
select pg_temp.count_is('1', 'a second tab joining at the same moment reads the member back instead of failing', 'owner',
  $q$select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = 'join_challenge'
       and pg_get_functiondef(p.oid) ilike '%on conflict do nothing%'$q$, 1);
select pg_temp.count_is('1', 'the uninvited account has no member row', 'owner',
  $q$select 1 from public.members where user_id = '{C}'$q$, 0);
select pg_temp.check('1', 'even the owner cannot add a member without an invite', 'owner',
  $q$insert into public.members (user_id, email, display_name, niche)
     values ('{C}', 'anansi-check-c@example.invalid', 'C', 'x')$q$, 'refused', 'foreign key');
select pg_temp.check('1', 'a member cannot write a member row directly', '{C}',
  $q$insert into public.members (user_id, email, display_name, niche)
     values ('{C}', 'anansi-check-d@example.invalid', 'C', 'x')$q$, 'refused', 'permission denied');
select pg_temp.check('1', 'a signed-out visitor cannot join', null,
  'select public.join_challenge()', 'refused', 'permission denied');
select pg_temp.check('1', 'a member cannot read the invite list', '{A}',
  'select * from public.invites', 'refused', 'permission denied');

-- ---------------------------------------------------------------------------
-- Rule 2: a member reads and writes only their own member row and cards.
-- ---------------------------------------------------------------------------

select pg_temp.count_is('2', 'a member sees only their own member row', '{A}',
  'select * from public.members', 1);
select pg_temp.count_is('2', 'a member cannot see another member''s row', '{A}',
  $q$select * from public.members where user_id = '{B}'$q$, 0);
select pg_temp.check('2', 'a member cannot edit their member row directly', '{A}',
  $q$update public.members set niche = 'changed' where user_id = '{A}'$q$, 'refused', 'permission denied');
select pg_temp.check('2', 'a member cannot delete their member row', '{A}',
  $q$delete from public.members where user_id = '{A}'$q$, 'refused', 'permission denied');

-- ---------------------------------------------------------------------------
-- Rule 3: a member reads only their own deck; only the owner changes topics.
-- ---------------------------------------------------------------------------

select pg_temp.count_is('3', 'the deck stays hidden until a card is dealt', '{A}',
  $q$select * from public.topics where title like 'Anansi check topic %'$q$, 0);
select pg_temp.count_is('3', 'the member is told how many topics their deck holds', '{A}',
  'select 1 from generate_series(1, public.deck_remaining())', 7);
select pg_temp.check('12', 'a member can ask the database for the Lagos date', '{A}',
  'select public.lagos_today()', 'ok');
select pg_temp.count_is('3', 'a member cannot see another deck', '{A}',
  $q$select * from public.topics where owner_email <> 'anansi-check-a@example.invalid'$q$, 0);
select pg_temp.count_is('3', 'a signed-in non-member sees no deck', '{C}',
  'select * from public.topics', 0);
select pg_temp.check('3', 'a member cannot add a topic', '{A}',
  $q$insert into public.topics (owner_email, number, title, angle)
     values ('anansi-check-a@example.invalid', 9, 'Anansi check topic A9', 'x')$q$, 'refused', 'permission denied');
select pg_temp.check('3', 'a member cannot change a topic', '{A}',
  $q$update public.topics set title = 'changed' where id = {tA1}$q$, 'refused', 'permission denied');
select pg_temp.check('3', 'a member cannot delete a topic', '{A}',
  $q$delete from public.topics where id = {tA1}$q$, 'refused', 'permission denied');
select pg_temp.check('3', 'a signed-out visitor cannot read topics', null,
  'select * from public.topics', 'refused', 'permission denied');

-- ---------------------------------------------------------------------------
-- Rule 4: each topic has exactly one owner.
-- ---------------------------------------------------------------------------

select pg_temp.check('4', 'a topic must have an owner', 'owner',
  $q$insert into public.topics (owner_email, number, title, angle)
     values (null, 1, 'Anansi check topic X', 'x')$q$, 'refused', 'null value');
select pg_temp.check('4', 'the same topic cannot go in a second deck', 'owner',
  $q$insert into public.topics (owner_email, number, title, angle)
     values ('anansi-check-b@example.invalid', 9, ' anansi CHECK topic a1 ', 'x')$q$, 'refused', 'topics_title_once');
select pg_temp.check('4', 'an owner must be on the invite list', 'owner',
  $q$insert into public.topics (owner_email, number, title, angle)
     values ('anansi-check-c@example.invalid', 1, 'Anansi check topic C1', 'x')$q$, 'refused', 'foreign key');

-- ---------------------------------------------------------------------------
-- Rules 5, 7, 8, 12: dealing.
-- Topic A4 was completed on an earlier day (an owner backfill), so A has
-- exactly three topics left to deal.
-- ---------------------------------------------------------------------------

select pg_temp.check('12', 'the owner can backfill a completed past card', 'owner',
  $q$insert into public.daily_cards (member_id, card_date, topic_id, reveal_order, status, video_link)
     values ('{A}', date '{today}' - 6, {tA4}, 1, 'picked', 'https://example.invalid/old')$q$, 'ok');

select pg_temp.check('5', 'first card of the day', '{A}', 'select public.deal_card()', 'ok');
select pg_temp.check('5', 'first re-roll', '{A}', 'select public.deal_card()', 'ok');
select pg_temp.check('5', 'second re-roll', '{A}', 'select public.deal_card()', 'ok');
select pg_temp.check('5', 'no fourth card', '{A}', 'select public.deal_card()', 'refused', 'anansi:no_cards_left');
select pg_temp.check('5', 'not even from the SQL editor', 'owner',
  $q$insert into public.daily_cards (member_id, card_date, topic_id, reveal_order)
     values ('{A}', date '{today}', {tA1}, 4)$q$, 'refused', 'check constraint');

select pg_temp.remember('c' || n, format(
  $q$select id::text from public.daily_cards
     where member_id = '{A}' and card_date = date '{today}' and reveal_order = %s$q$, n))
from generate_series(1, 3) n;

select pg_temp.count_is('12', 'every dealt card carries the database''s Lagos date', 'owner',
  $q$select * from public.daily_cards
     where member_id = '{A}' and card_date = public.lagos_today()$q$, 3);
select pg_temp.check('12', 'a member cannot insert a card with their own date', '{A}',
  $q$insert into public.daily_cards (member_id, card_date, topic_id, reveal_order)
     values ('{A}', date '2020-01-01', {tA1}, 1)$q$, 'refused', 'permission denied');
-- Second lock: a write that reaches the table on a member's behalf and sends
-- its own date is given the database's date anyway. D joins for this, and the
-- check reads back the date that was stored.
select pg_temp.check('1', 'a third invited account joins', '{D}',
  'select public.join_challenge()', 'ok');
select pg_temp.check('12', 'a member-signed insert is dated by the database', 'owner',
  $q$select set_config('request.jwt.claims', '{"sub":"{D}","role":"authenticated"}', true);
     do $d$
     declare stored date;
     begin
       insert into public.daily_cards (member_id, card_date, topic_id, reveal_order)
       values ('{D}', date '2020-01-01', {tD1}, 1)
       returning card_date into stored;
       raise exception 'stored as %', stored;
     end $d$$q$, 'refused', 'stored as {today}');

select pg_temp.check('12', 'a dealt card''s date never changes', 'owner',
  $q$update public.daily_cards set card_date = card_date - 1 where id = {c1}$q$, 'refused', 'anansi:card_fixed');

select pg_temp.count_is('3', 'a member sees exactly the topics dealt to them', '{A}',
  'select * from public.topics', 4);
select pg_temp.count_is('3', 'the deck count leaves out the completed topic', '{A}',
  'select 1 from generate_series(1, public.deck_remaining())', 6);

select pg_temp.count_is('7', 'three different topics today', 'owner',
  $q$select distinct topic_id from public.daily_cards
     where member_id = '{A}' and card_date = date '{today}'$q$, 3);
select pg_temp.check('7', 'the same topic twice on one date is refused', 'owner',
  $q$insert into public.daily_cards (member_id, card_date, topic_id, reveal_order)
     values ('{A}', date '{today}' - 9, {tA1}, 1),
            ('{A}', date '{today}' - 9, {tA1}, 2)$q$, 'refused', 'cards_topic_once_per_day');

select pg_temp.count_is('8', 'the completed topic was not dealt', 'owner',
  $q$select * from public.daily_cards
     where member_id = '{A}' and card_date = date '{today}' and topic_id = {tA4}$q$, 0);
select pg_temp.count_is('8', 'every dealt topic is from the member''s own deck', 'owner',
  $q$select * from public.daily_cards c join public.topics t on t.id = c.topic_id
     where c.member_id = '{A}' and t.owner_email <> 'anansi-check-a@example.invalid'$q$, 0);
select pg_temp.check('8', 'a card from someone else''s deck is refused', 'owner',
  $q$insert into public.daily_cards (member_id, card_date, topic_id, reveal_order)
     values ('{A}', date '{today}' - 8, {tB1}, 1)$q$, 'refused', 'anansi:not_your_topic');
select pg_temp.check('8', 'a completed topic is never dealt again', 'owner',
  $q$insert into public.daily_cards (member_id, card_date, topic_id, reveal_order)
     values ('{A}', date '{today}' - 7, {tA4}, 1)$q$, 'refused', 'anansi:topic_used');
select pg_temp.check('8', 'a member with an empty deck is told so', '{B}',
  'select public.deal_card(), public.deal_card(), public.deal_card()', 'refused', 'anansi:deck_empty');
select pg_temp.check('8', 'a signed-in non-member gets no card', '{C}',
  'select public.deal_card()', 'refused', 'anansi:not_a_member');
select pg_temp.check('8', 'a signed-out visitor gets no card', null,
  'select public.deal_card()', 'refused', 'permission denied');

select pg_temp.check('2', 'B deals two cards for the next check', '{B}',
  'select public.deal_card(), public.deal_card()', 'ok');
select pg_temp.count_is('2', 'a member cannot see another member''s cards', '{A}',
  $q$select * from public.daily_cards where member_id = '{B}'$q$, 0);
select pg_temp.remember('b1', $q$select id::text from public.daily_cards
  where member_id = '{B}' and reveal_order = 1 and card_date = date '{today}'$q$);

-- ---------------------------------------------------------------------------
-- Rules 6, 9, 10: picking and the link.
-- ---------------------------------------------------------------------------

select pg_temp.check('9', 'no link on a card that is not picked', '{A}',
  $q$select public.set_link({c1}, 'https://example.invalid/v')$q$, 'refused', 'anansi:not_picked');
select pg_temp.check('9', 'not even from the SQL editor', 'owner',
  $q$update public.daily_cards set video_link = 'https://example.invalid/v' where id = {c1}$q$,
  'refused', 'cards_link_only_when_picked');

select pg_temp.check('6', 'pick a card', '{A}', 'select public.pick_card({c1})', 'ok');
select pg_temp.check('6', 'switch the pick', '{A}', 'select public.pick_card({c2})', 'ok');
select pg_temp.count_is('6', 'one picked card, the new one', 'owner',
  $q$select * from public.daily_cards
     where member_id = '{A}' and card_date = date '{today}' and status = 'picked' and id = {c2}$q$, 1);
select pg_temp.count_is('6', 'still exactly one picked card that day', 'owner',
  $q$select * from public.daily_cards
     where member_id = '{A}' and card_date = date '{today}' and status = 'picked'$q$, 1);
select pg_temp.check('6', 'two picks on one date are refused', 'owner',
  $q$update public.daily_cards set status = 'picked' where id = {c3}$q$, 'refused', 'cards_one_pick_per_day');
select pg_temp.check('2', 'a member cannot pick another member''s card', '{A}',
  'select public.pick_card({b1})', 'refused', 'anansi:no_such_card');
select pg_temp.check('2', 'a member cannot change a card directly', '{A}',
  $q$update public.daily_cards set status = 'picked' where id = {c3}$q$, 'refused', 'permission denied');

select pg_temp.check('9', 'a link must be a web address', '{A}',
  $q$select public.set_link({c2}, 'javascript:alert(1)')$q$, 'refused', 'anansi:link_not_web');
select pg_temp.check('9', 'paste the link on the picked card', '{A}',
  $q$select public.set_link({c2}, '  https://example.invalid/first  ')$q$, 'ok');
select pg_temp.remember('done_at', $q$select completed_at::text from public.daily_cards where id = {c2}$q$);
select pg_temp.check('11', 'correct the link before the deadline', '{A}',
  $q$select public.set_link({c2}, 'https://example.invalid/fixed')$q$, 'ok');
select pg_temp.count_is('11', 'the correction keeps the first completion time', 'owner',
  $q$select * from public.daily_cards where id = {c2}
     and video_link = 'https://example.invalid/fixed' and completed_at = '{done_at}'::timestamptz$q$, 1);
select pg_temp.check('10', 'the pick cannot switch once a link is pasted', '{A}',
  'select public.pick_card({c1})', 'refused', 'anansi:pick_locked');
select pg_temp.check('10', 'not even from the SQL editor', 'owner',
  $q$update public.daily_cards set status = 'offered' where id = {c2}$q$, 'refused', 'anansi:pick_locked');
select pg_temp.check('10', 'a blank link is refused', '{A}',
  $q$select public.set_link({c2}, '   ')$q$, 'refused', 'anansi:link_blank');
select pg_temp.check('10', 'a pasted link cannot be removed', 'owner',
  $q$update public.daily_cards set video_link = null, completed_at = null where id = {c2}$q$,
  'refused', 'anansi:link_permanent');
select pg_temp.check('2', 'a member cannot put a link on another member''s card', '{A}',
  $q$select public.set_link({b1}, 'https://example.invalid/x')$q$, 'refused', 'anansi:no_such_card');

-- ---------------------------------------------------------------------------
-- Rule 11: the link window closes at 12:00 noon Lagos time the next day
-- (06:00 until 2026-12-01; spec 0014, AC-64).
-- Cards from earlier dates are made by the owner (a backfill), then the member
-- tries to finish them. They use A's two topics nobody has completed: cards
-- are dealt at random, so which ones those are differs from run to run.
-- ---------------------------------------------------------------------------

select pg_temp.remember('free' || n, format($q$
  select t.id::text from public.topics t
  where t.owner_email = 'anansi-check-a@example.invalid'
    and not exists (select 1 from public.daily_cards c where c.topic_id = t.id and c.video_link is not null)
  order by t.number offset %s limit 1$q$, n - 1))
from generate_series(1, 3) n;

insert into public.daily_cards (member_id, card_date, topic_id, reveal_order, status)
values ('a0000000-0000-4000-8000-00000000c0a1', public.lagos_today() - 2,
        (select val::bigint from check_ids where name = 'free1'), 1, 'picked');
select pg_temp.remember('old', $q$select id::text from public.daily_cards
  where member_id = '{A}' and card_date = date '{today}' - 2$q$);

select pg_temp.check('11', 'a link two days late is refused', '{A}',
  $q$select public.set_link({old}, 'https://example.invalid/late')$q$, 'refused', 'anansi:window_closed');

insert into public.daily_cards (member_id, card_date, topic_id, reveal_order, status)
values ('a0000000-0000-4000-8000-00000000c0a1', public.lagos_today() - 2,
        (select val::bigint from check_ids where name = 'free3'), 2, 'offered');
select pg_temp.remember('old_offer', $q$select id::text from public.daily_cards
  where member_id = '{A}' and card_date = date '{today}' - 2 and reveal_order = 2$q$);
select pg_temp.check('11', 'a pick two days late is refused', '{A}',
  'select public.pick_card({old_offer})', 'refused', 'anansi:window_closed');

insert into public.daily_cards (member_id, card_date, topic_id, reveal_order, status)
values ('a0000000-0000-4000-8000-00000000c0a1', public.lagos_today() - 1,
        (select val::bigint from check_ids where name = 'free2'), 1, 'picked');
select pg_temp.remember('yesterday', $q$select id::text from public.daily_cards
  where member_id = '{A}' and card_date = date '{today}' - 1$q$);

-- Before noon yesterday's card is still open; after it, it is closed. The
-- check expects whichever is true at the moment it runs.
select pg_temp.check('11',
  case when now() < ((public.lagos_today() + time '12:00') at time zone 'Africa/Lagos')
       then 'yesterday''s card is still open before noon'
       else 'yesterday''s card is closed after noon' end,
  '{A}', $q$select public.set_link({yesterday}, 'https://example.invalid/overnight')$q$,
  case when now() < ((public.lagos_today() + time '12:00') at time zone 'Africa/Lagos')
       then 'ok' else 'refused' end,
  case when now() < ((public.lagos_today() + time '12:00') at time zone 'Africa/Lagos')
       then null else 'anansi:window_closed' end);

-- The deadline itself: noon in Lagos (UTC+1, no daylight saving) is 11:00 UTC.
select pg_temp.count_is('11', 'the deadline for 1 Dec is 11:00 UTC on 2 Dec', 'owner',
  $q$select 1 where public.lagos_today() is not null
     and (select private.link_deadline(date '2026-12-01')) = timestamptz '2026-12-02 11:00:00+00'$q$, 1);
-- The members' morning: a link at 07:00 the next day is inside the window (it
-- was refused under 06:00); one at 12:00 exactly is not (the lock refuses at
-- or after the deadline).
select pg_temp.count_is('11', 'a link at 07:00 the next day is in time', 'owner',
  $q$select 1 where timestamptz '2026-12-02 07:00:00+01' < private.link_deadline(date '2026-12-01')$q$, 1);
select pg_temp.count_is('11', 'a link at 12:00 the next day is too late', 'owner',
  $q$select 1 where timestamptz '2026-12-02 12:00:00+01' >= private.link_deadline(date '2026-12-01')$q$, 1);

-- Phase 7: the app asks the database whether yesterday is still open, and the
-- answer matches the deadline above (it reads no clock of its own).
select pg_temp.count_is('11', 'yesterday_open() gives yesterday''s date before noon and nothing after', '{A}',
  $q$select 1 where public.yesterday_open() is not distinct from
     case when now() < ((public.lagos_today() + time '12:00') at time zone 'Africa/Lagos')
          then public.lagos_today() - 1 end$q$, 1);
select pg_temp.check('11', 'a signed-out visitor cannot ask yesterday_open()', null,
  'select public.yesterday_open()', 'refused', 'permission denied');

select pg_temp.check('11', 'the owner can still backfill a late link', 'owner',
  $q$update public.daily_cards set video_link = 'https://example.invalid/backfill' where id = {old}$q$, 'ok');
select pg_temp.check('11', 'editing a link after the deadline is refused', '{A}',
  $q$select public.set_link({old}, 'https://example.invalid/edited-late')$q$, 'refused', 'anansi:window_closed');

-- ---------------------------------------------------------------------------
-- Phase 8: streaks, worked out and never stored. Hand-made dates, with today
-- as 10 Dec; at 09:00 yesterday (9 Dec) is still open, after noon it is not.
-- ---------------------------------------------------------------------------

create or replace function pg_temp.streak_is(
  check_name text, done text, yesterday_still_open boolean, want_current integer, want_longest integer
) returns void language plpgsql as $$
declare
  s record;
begin
  begin
    select * into s from private.streak_counts(done::date[], date '2026-12-10',
      case when yesterday_still_open then date '2026-12-09' end);
  exception when others then
    -- An error is a failed row, never a missing one.
    insert into check_results (rule, check_name, expected, outcome, passed)
    values ('streak', check_name, format('current %s, longest %s', want_current, want_longest),
            'refused: ' || sqlerrm, false);
    return;
  end;
  insert into check_results (rule, check_name, expected, outcome, passed)
  values ('streak', check_name,
          format('current %s, longest %s', want_current, want_longest),
          format('current %s, longest %s', s.current_streak, s.longest_streak),
          s.current_streak is not distinct from want_current and s.longest_streak is not distinct from want_longest);
end $$;

select pg_temp.streak_is('no links ever', '{}', false, 0, 0);
select pg_temp.streak_is('only today linked', '{2026-12-10}', false, 1, 1);
select pg_temp.streak_is('8, 9 and 10 Dec linked', '{2026-12-08,2026-12-09,2026-12-10}', false, 3, 3);
select pg_temp.streak_is('8 and 9 linked, today still open', '{2026-12-08,2026-12-09}', false, 2, 2);
select pg_temp.streak_is('7 and 8 linked at 09:00: yesterday open, not a break', '{2026-12-07,2026-12-08}', true, 2, 2);
select pg_temp.streak_is('7 and 8 linked after noon: yesterday closed, a break', '{2026-12-07,2026-12-08}', false, 0, 2);
select pg_temp.streak_is('7, 8 and 10 linked at 09:00: the open 9th sits inside', '{2026-12-07,2026-12-08,2026-12-10}', true, 3, 3);
select pg_temp.streak_is('7, 8 and 10 linked after noon: best falls back to 2', '{2026-12-07,2026-12-08,2026-12-10}', false, 1, 2);
select pg_temp.streak_is('1-4, 6-7 and 9-10 linked', '{2026-12-01,2026-12-02,2026-12-03,2026-12-04,2026-12-06,2026-12-07,2026-12-09,2026-12-10}', false, 2, 4);
select pg_temp.streak_is('1-5 linked only', '{2026-12-01,2026-12-02,2026-12-03,2026-12-04,2026-12-05}', false, 0, 5);
select pg_temp.streak_is('a date twice counts once', '{2026-12-09,2026-12-09,2026-12-10}', false, 2, 2);
select pg_temp.streak_is('a date after today is ignored', '{2026-12-10,2026-12-11,2026-12-12}', false, 1, 1);
select pg_temp.streak_is('no rest days: a gap across a month end breaks', '{2026-11-29,2026-11-30,2026-12-02,2026-12-10}', false, 1, 2);

-- my_streaks() counts the caller's own linked cards and nobody else's.
select pg_temp.remember('A_streaks', $q$select row(s.current_streak, s.longest_streak)::text
  from private.streak_counts(array(select card_date from public.daily_cards
         where member_id = '{A}' and video_link is not null),
       public.lagos_today(),
       case when now() < ((public.lagos_today() + time '12:00') at time zone 'Africa/Lagos')
            then public.lagos_today() - 1 end) s$q$);
select pg_temp.remember('B_streaks', $q$select row(s.current_streak, s.longest_streak)::text
  from private.streak_counts(array(select card_date from public.daily_cards
         where member_id = '{B}' and video_link is not null),
       public.lagos_today(),
       case when now() < ((public.lagos_today() + time '12:00') at time zone 'Africa/Lagos')
            then public.lagos_today() - 1 end) s$q$);
select pg_temp.count_is('streak', 'my_streaks() gives a member the count of their own links', '{A}',
  $q$select 1 from public.my_streaks() m where row(m.current_streak, m.longest_streak)::text = '{A_streaks}'$q$, 1);
select pg_temp.count_is('streak', 'my_streaks() gives a second member only their own', '{B}',
  $q$select 1 from public.my_streaks() m where row(m.current_streak, m.longest_streak)::text = '{B_streaks}'$q$, 1);
select pg_temp.count_is('streak', 'the check above is not trivially empty: member A has a link', 'owner',
  $q$select 1 from public.daily_cards where member_id = '{A}' and video_link is not null limit 1$q$, 1);
select pg_temp.check('streak', 'an account that has not joined cannot ask my_streaks()', '{C}',
  'select public.my_streaks()', 'refused', 'anansi:not_a_member');
select pg_temp.check('streak', 'a signed-out visitor cannot ask my_streaks()', null,
  'select public.my_streaks()', 'refused', 'permission denied');

-- ---------------------------------------------------------------------------
-- The browser roles reach nothing private.
-- ---------------------------------------------------------------------------

select pg_temp.check('-', 'a member cannot call a private helper', '{A}',
  'select private.lagos_today()', 'refused', 'permission denied');
select pg_temp.check('-', 'a signed-out visitor cannot read cards', null,
  'select * from public.daily_cards', 'refused', 'permission denied');
select pg_temp.count_is('-', 'the browser roles hold no table right beyond reading', 'owner',
  $q$select 1 from information_schema.role_table_grants g
     where g.table_schema = 'public'
       and g.table_name in ('invites', 'members', 'topics', 'daily_cards')
       and g.grantee in ('anon', 'authenticated')
       and not (g.grantee = 'authenticated' and g.privilege_type = 'SELECT' and g.table_name <> 'invites')$q$, 0);
select pg_temp.count_is('-', 'the browser roles cannot use the id counters', 'owner',
  $q$select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
     cross join (values ('anon'), ('authenticated')) r(role)
     where n.nspname = 'public' and c.relname in ('topics_id_seq', 'daily_cards_id_seq')
       and (has_sequence_privilege(r.role, c.oid, 'USAGE') or has_sequence_privilege(r.role, c.oid, 'UPDATE'))$q$, 0);
select pg_temp.count_is('-', 'no private helper is callable by the browser, except the deck policy''s', 'owner',
  $q$select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     cross join (values ('anon'), ('authenticated')) r(role)
     where n.nspname = 'private' and has_function_privilege(r.role, p.oid, 'execute')
       and not (r.role = 'authenticated' and p.proname = 'my_email')$q$, 0);
select pg_temp.count_is('-', 'a signed-out visitor can call none of the member functions', 'owner',
  $q$select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and p.proname in ('join_challenge', 'lagos_today', 'deal_card', 'pick_card', 'set_link', 'deck_remaining', 'yesterday_open', 'my_streaks')
       and has_function_privilege('anon', p.oid, 'execute')$q$, 0);

-- ---------------------------------------------------------------------------
-- Clean up everything the check made, then report.
-- ---------------------------------------------------------------------------

delete from public.daily_cards
where member_id in (select user_id from public.members where email like 'anansi-check-%@example.invalid');
delete from public.members where email like 'anansi-check-%@example.invalid';
delete from public.topics where owner_email like 'anansi-check-%@example.invalid';
delete from public.invites where email like 'anansi-check-%@example.invalid';
delete from auth.users where email like 'anansi-check-%@example.invalid';

select
  n,
  rule,
  check_name,
  expected,
  outcome,
  passed,
  (select count(*) filter (where not passed) from check_results) as failures_in_run
from check_results
order by n;
