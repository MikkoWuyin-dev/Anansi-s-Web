-- Anansi's Web v2: the four tables, the twelve rules and row-level security.
--
-- Spec 0014 ("Rules the database enforces") is the contract; each rule's
-- number is written next to the line that enforces it. Run this file once, as
-- a whole, in the Supabase SQL editor. It runs in one transaction, so it either
-- applies completely or not at all.
--
-- How members write: never to a table. The browser role `authenticated` can
-- only SELECT its own rows; every change goes through four functions below
-- (join_challenge, deal_card, pick_card, set_link), which check the rules and
-- write on the member's behalf. Constraints and triggers hold the rules for
-- every writer, including the SQL editor, except where noted: rules 11 and 12
-- bind members, so the owner can still backfill past dates by hand (Phase 9).

begin;

-- ---------------------------------------------------------------------------
-- Helpers that are not part of the public API. Supabase exposes the `public`
-- schema over HTTP; `private` is not exposed.
-- ---------------------------------------------------------------------------

create schema if not exists private;

-- Rule 12: the Lagos calendar date comes from the database clock.
create or replace function private.lagos_today()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'Africa/Lagos')::date
$$;

-- Rule 11: a card's link can be set or edited until 06:00 Lagos time on the
-- day after the card's date.
create or replace function private.link_deadline(card_date date)
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select ((card_date + 1) + time '06:00') at time zone 'Africa/Lagos'
$$;

-- True when the write is made for a signed-in member: the browser role
-- itself, or a member function acting on a request that carries the member's
-- sign-in token. The owner in the SQL editor sends no token, so rules 11 and
-- 12 leave the owner free to backfill past dates.
create or replace function private.member_write()
returns boolean
language sql
stable
set search_path = ''
as $$
  select current_user in ('authenticated', 'anon') or auth.uid() is not null
$$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

-- One email allowed to join. Written only by the owner.
create table public.invites (
  email text primary key
    check (email = lower(btrim(email)) and email like '_%@_%'),
  niche text not null check (btrim(niche) <> ''),
  invited_at timestamptz not null default now()
);

-- One signed-in friend. Rule 1: the email must be on the invite list, by
-- foreign key, so no writer can create a member without an invite.
create table public.members (
  -- Restrict: deleting a sign-in must not silently erase a member's history.
  user_id uuid primary key references auth.users (id) on delete restrict,
  email text not null unique references public.invites (email) on update cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 80),
  niche text not null,
  joined_at timestamptz not null default now()
);

-- One topic in one person's deck. The owner is the invite (decided
-- 2026-11-29), so decks can be loaded before their owner first signs in.
-- Rule 4: a single, required owner column, and a title is unique across all
-- decks, so no topic can sit in two decks.
create table public.topics (
  id bigint generated always as identity primary key,
  owner_email text not null references public.invites (email) on update cascade,
  number integer not null check (number > 0),
  title text not null check (btrim(title) <> ''),
  angle text not null check (btrim(angle) <> ''),
  constraint topics_number_per_deck unique (owner_email, number)
);

create unique index topics_title_once on public.topics (lower(btrim(title)));

-- One topic shown to one member on one Lagos date. A completed card is a
-- picked card with a link.
create table public.daily_cards (
  id bigint generated always as identity primary key,
  member_id uuid not null references public.members (user_id) on delete restrict,
  card_date date not null default private.lagos_today(),            -- rule 12
  topic_id bigint not null references public.topics (id),
  reveal_order smallint not null check (reveal_order between 1 and 3), -- rule 5
  status text not null default 'offered' check (status in ('offered', 'picked')),
  -- A web link of sane length. Not a check that the video exists (a non-goal),
  -- only that the value can never be a script.
  video_link text check (video_link is null
    or (char_length(video_link) between 1 and 2048 and video_link ~* '^https?://\S+$')),
  completed_at timestamptz,
  dealt_at timestamptz not null default now(),
  constraint cards_three_per_day unique (member_id, card_date, reveal_order),   -- rule 5
  constraint cards_topic_once_per_day unique (member_id, card_date, topic_id),  -- rule 7
  constraint cards_link_only_when_picked
    check (video_link is null or status = 'picked'),                          -- rule 9
  constraint cards_completed_means_link
    check ((video_link is null) = (completed_at is null))
);

-- Rule 6: at most one picked card per member per Lagos date.
create unique index cards_one_pick_per_day
  on public.daily_cards (member_id, card_date)
  where status = 'picked';

-- Rule 8 (with the trigger below): a topic is used only when its card is
-- completed, and it can be completed only once.
create unique index cards_topic_completed_once
  on public.daily_cards (topic_id)
  where video_link is not null;

create index cards_member_date on public.daily_cards (member_id, card_date);
create index topics_owner on public.topics (owner_email);

-- ---------------------------------------------------------------------------
-- The card trigger: the rules a constraint cannot express.
-- ---------------------------------------------------------------------------

create or replace function private.check_card()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  member_email text;
  topic_owner text;
begin
  if tg_op = 'INSERT' then
    -- Rule 12: a member's card is dated by the database, whatever was sent.
    if private.member_write() then
      new.card_date := private.lagos_today();
    end if;

    -- Rule 8: dealt only from the member's own deck...
    select m.email into member_email from public.members m where m.user_id = new.member_id;
    select t.owner_email into topic_owner from public.topics t where t.id = new.topic_id;

    if member_email is distinct from topic_owner then
      raise exception 'anansi:not_your_topic'
        using errcode = 'P0001', detail = 'Rule 8: a card is dealt only from the member''s own deck.';
    end if;

    -- ...and only from topics nobody has completed yet.
    if exists (
      select 1 from public.daily_cards c
      where c.topic_id = new.topic_id and c.video_link is not null
    ) then
      raise exception 'anansi:topic_used'
        using errcode = 'P0001', detail = 'Rule 8: a completed topic is never dealt again.';
    end if;

    if new.video_link is not null and new.completed_at is null then
      new.completed_at := now();
    end if;

    return new;
  end if;

  -- UPDATE. A card's identity never changes after it is dealt (rules 7, 8, 12).
  if new.member_id is distinct from old.member_id
     or new.topic_id is distinct from old.topic_id
     or new.card_date is distinct from old.card_date
     or new.reveal_order is distinct from old.reveal_order
     or new.dealt_at is distinct from old.dealt_at then
    raise exception 'anansi:card_fixed'
      using errcode = 'P0001', detail = 'A dealt card keeps its member, topic, date and order.';
  end if;

  -- A link is corrected, never removed (decided 2026-11-29), so a completed
  -- day cannot be undone and the pick stays locked.
  if old.video_link is not null and new.video_link is null then
    raise exception 'anansi:link_permanent'
      using errcode = 'P0001', detail = 'A pasted link can be edited but not removed.';
  end if;

  -- Rule 10: once any card of that day has a link, the pick cannot switch.
  if new.status is distinct from old.status and exists (
    select 1 from public.daily_cards c
    where c.member_id = new.member_id
      and c.card_date = new.card_date
      and c.video_link is not null
  ) then
    raise exception 'anansi:pick_locked'
      using errcode = 'P0001', detail = 'Rule 10: a linked day''s pick cannot be switched.';
  end if;

  -- Rule 11: a member sets or edits a link, or changes a pick, only until
  -- 06:00 Lagos time on the day after the card's date.
  if private.member_write()
     and (new.video_link is distinct from old.video_link or new.status is distinct from old.status)
     and clock_timestamp() >= private.link_deadline(new.card_date) then
    raise exception 'anansi:window_closed'
      using errcode = 'P0001', detail = 'Rule 11: links close at 06:00 Lagos time the next day.';
  end if;

  -- The first link completes the card; later edits keep the first time.
  if old.video_link is null and new.video_link is not null then
    new.completed_at := coalesce(new.completed_at, now());
  elsif old.video_link is not null and private.member_write() then
    new.completed_at := old.completed_at;
  end if;

  return new;
end;
$$;

create trigger daily_cards_rules
  before insert or update on public.daily_cards
  for each row execute function private.check_card();

-- ---------------------------------------------------------------------------
-- Row-level security (rules 2 and 3). Supabase grants every new table to the
-- browser roles by default; the grants are reset here and RLS is the guard.
-- ---------------------------------------------------------------------------

-- The signed-in member's invite email, for the topic policy. Security definer
-- so the policy does not depend on the members table's own policy.
create or replace function private.my_email()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select m.email from public.members m where m.user_id = auth.uid()
$$;

alter table public.invites enable row level security;
alter table public.members enable row level security;
alter table public.topics enable row level security;
alter table public.daily_cards enable row level security;

revoke all on public.invites, public.members, public.topics, public.daily_cards
  from anon, authenticated;
revoke all on sequence public.topics_id_seq, public.daily_cards_id_seq
  from anon, authenticated;

grant select on public.members, public.topics, public.daily_cards to authenticated;

-- invites: no policy at all, so no member can read the list.

create policy members_read_own on public.members
  for select to authenticated
  using (user_id = (select auth.uid()));                            -- rule 2

-- Rule 3, narrowed by the owner on 2026-11-29: a member reads a topic of
-- their own deck only once it has been dealt to them, so the rest of the deck
-- (titles and angles) stays a surprise. deck_remaining() gives the count.
create policy topics_read_dealt on public.topics
  for select to authenticated
  using (
    owner_email = (select private.my_email())
    and exists (
      select 1 from public.daily_cards c
      where c.topic_id = topics.id and c.member_id = (select auth.uid())
    )
  );

create policy cards_read_own on public.daily_cards
  for select to authenticated
  using (member_id = (select auth.uid()));                          -- rule 2

-- ---------------------------------------------------------------------------
-- The member functions: the only way a member changes anything.
-- Errors are raised as 'anansi:<reason>' so the app can explain a refusal.
-- ---------------------------------------------------------------------------

-- The current member, or a refusal when the caller has not joined.
create or replace function private.require_member()
returns public.members
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me public.members;
begin
  select * into me from public.members where user_id = auth.uid();
  if not found then
    raise exception 'anansi:not_a_member' using errcode = 'P0001';
  end if;
  return me;
end;
$$;

-- Rule 1: the first sign-in becomes a member only if the account's email is
-- on the invite list. Safe to call on every sign-in: a member gets their row.
create or replace function public.join_challenge()
returns public.members
language plpgsql
security definer
set search_path = ''
as $$
declare
  account auth.users;
  invite public.invites;
  me public.members;
begin
  if auth.uid() is null then
    raise exception 'anansi:signed_out' using errcode = 'P0001';
  end if;

  select * into me from public.members where user_id = auth.uid();
  if found then
    return me;
  end if;

  select * into account from auth.users where id = auth.uid();

  -- Google sign-in only, with a confirmed address, so nobody can claim a
  -- friend's invite by registering their email some other way.
  if account.email_confirmed_at is null
     or not (coalesce(account.raw_app_meta_data ->> 'provider', '') = 'google'
             or coalesce(account.raw_app_meta_data -> 'providers', '[]'::jsonb) ? 'google') then
    raise exception 'anansi:google_only'
      using errcode = 'P0001', detail = 'Rule 1: members join with a confirmed Google account.';
  end if;

  select * into invite from public.invites where email = lower(btrim(account.email));

  if not found then
    raise exception 'anansi:not_invited'
      using errcode = 'P0001', detail = 'Rule 1: only an invited email can become a member.';
  end if;

  insert into public.members (user_id, email, display_name, niche)
  values (
    account.id,
    invite.email,
    left(coalesce(
      nullif(btrim(account.raw_user_meta_data ->> 'full_name'), ''),
      nullif(btrim(account.raw_user_meta_data ->> 'name'), ''),
      split_part(invite.email, '@', 1)
    ), 80),
    invite.niche
  )
  returning * into me;

  return me;
end;
$$;

-- Today's Lagos date, so the browser never uses its own clock (rule 12).
create or replace function public.lagos_today()
returns date
language sql
stable
security definer
set search_path = ''
as $$
  select private.lagos_today()
$$;

-- Deal the next card for today: the first card, or a re-roll (rules 5, 7, 8).
create or replace function public.deal_card()
returns public.daily_cards
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.members;
  today date := private.lagos_today();
  dealt integer;
  chosen bigint;
  card public.daily_cards;
begin
  me := private.require_member();

  -- One deal at a time per member, so a phone and a laptop pressing together
  -- still stop at three cards.
  perform 1 from public.members where user_id = me.user_id for update;

  select count(*) into dealt
  from public.daily_cards
  where member_id = me.user_id and card_date = today;

  if dealt >= 3 then
    raise exception 'anansi:no_cards_left'
      using errcode = 'P0001', detail = 'Rule 5: at most 3 cards per Lagos date.';
  end if;

  select t.id into chosen
  from public.topics t
  where t.owner_email = me.email
    -- rule 8: never a completed topic
    and not exists (
      select 1 from public.daily_cards c
      where c.topic_id = t.id and c.video_link is not null
    )
    -- rule 7, and nothing on an earlier day that is still open (00:00-06:00),
    -- where it could still be picked and completed
    and not exists (
      select 1 from public.daily_cards c
      where c.member_id = me.user_id
        and c.topic_id = t.id
        and (c.card_date = today or now() < private.link_deadline(c.card_date))
    )
  order by random()
  limit 1;

  if chosen is null then
    raise exception 'anansi:deck_empty' using errcode = 'P0001';
  end if;

  insert into public.daily_cards (member_id, topic_id, reveal_order)
  values (me.user_id, chosen, dealt + 1)
  returning * into card;

  return card;
end;
$$;

-- Pick one of the member's revealed cards; switches until a link is pasted
-- (rules 6, 10, 11).
create or replace function public.pick_card(card_id bigint)
returns public.daily_cards
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.members;
  target public.daily_cards;
begin
  me := private.require_member();

  -- The same per-member lock as deal_card, so two devices never race.
  perform 1 from public.members where user_id = me.user_id for update;

  select * into target
  from public.daily_cards
  where id = card_id and member_id = me.user_id;

  if not found then
    raise exception 'anansi:no_such_card' using errcode = 'P0001';
  end if;

  if target.status = 'picked' then
    return target;
  end if;

  if exists (
    select 1 from public.daily_cards c
    where c.topic_id = target.topic_id and c.video_link is not null
  ) then
    raise exception 'anansi:topic_used'
      using errcode = 'P0001', detail = 'Rule 8: that topic has been completed on another card.';
  end if;

  -- Unpick the day's other card first, so rule 6's index never sees two.
  update public.daily_cards
  set status = 'offered'
  where member_id = me.user_id
    and card_date = target.card_date
    and status = 'picked';

  update public.daily_cards
  set status = 'picked'
  where id = target.id
  returning * into target;

  return target;
end;
$$;

-- Set or correct the video link on the member's picked card (rules 9, 10, 11).
create or replace function public.set_link(card_id bigint, link text)
returns public.daily_cards
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.members;
  target public.daily_cards;
  clean text := btrim(link);
begin
  me := private.require_member();

  if clean is null or clean = '' then
    raise exception 'anansi:link_blank' using errcode = 'P0001';
  end if;

  if char_length(clean) > 2048 then
    raise exception 'anansi:link_too_long' using errcode = 'P0001';
  end if;

  if clean !~* '^https?://\S+$' then
    raise exception 'anansi:link_not_web'
      using errcode = 'P0001', detail = 'Paste the video''s web address, starting with https://.';
  end if;

  perform 1 from public.members where user_id = me.user_id for update;

  select * into target
  from public.daily_cards
  where id = card_id and member_id = me.user_id;

  if not found then
    raise exception 'anansi:no_such_card' using errcode = 'P0001';
  end if;

  if target.status <> 'picked' then
    raise exception 'anansi:not_picked'
      using errcode = 'P0001', detail = 'Rule 9: a link goes only on the picked card.';
  end if;

  begin
    update public.daily_cards
    set video_link = clean
    where id = target.id
    returning * into target;
  exception when unique_violation then
    raise exception 'anansi:topic_used'
      using errcode = 'P0001', detail = 'Rule 8: that topic has been completed on another card.';
  end;

  return target;
end;
$$;

-- How many topics the member's deck still holds: their topics with no
-- completed card. The deck itself stays hidden (rule 3).
create or replace function public.deck_remaining()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer
  from public.topics t
  where t.owner_email = (select m.email from public.members m where m.user_id = auth.uid())
    and not exists (
      select 1 from public.daily_cards c
      where c.topic_id = t.id and c.video_link is not null
    )
$$;

-- Only signed-in members may call the member functions; nobody may call the
-- private helpers over the API.
revoke all on function
  public.join_challenge(), public.lagos_today(), public.deal_card(),
  public.pick_card(bigint), public.set_link(bigint, text), public.deck_remaining()
  from public, anon;

grant execute on function
  public.join_challenge(), public.lagos_today(), public.deal_card(),
  public.pick_card(bigint), public.set_link(bigint, text), public.deck_remaining()
  to authenticated;

revoke all on all functions in schema private from public, anon, authenticated;
revoke all on schema private from public, anon, authenticated;

-- The topic policy calls private.my_email() as the signed-in role.
grant usage on schema private to authenticated;
grant execute on function private.my_email() to authenticated;

commit;
