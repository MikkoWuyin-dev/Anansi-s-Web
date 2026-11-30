-- Anansi's Web v2, Phase 8: the current and longest streak (spec 0014, AC-41 to AC-43)
--
-- A streak is consecutive Lagos dates with a completed card (a link). It is
-- never stored (MCD D4): each read works it out from the member's own rows,
-- with today's date from the database clock (rule 12).
--
-- Counting back from today, a linked date adds one; a date that is still
-- open and has no link (today always; yesterday until 06:00, the same rule as
-- yesterday_open()) is skipped, neither adding nor breaking; the first closed
-- date with no link ends the count. The longest streak is the longest run of
-- back-to-back linked dates, or the current streak if that is longer (it can
-- be, while an open day sits inside it). No rest days.
--
-- Read only. Run once, after 20261130130000_yesterday_open.sql. Running it
-- again is safe: it replaces the functions with the same ones.

begin;

-- The counting itself, with no table reads, so the rule check can feed it
-- hand-made dates. open_yesterday is yesterday's date while it is still
-- open, otherwise null (what yesterday_open() returns).
create or replace function private.streak_counts(
  done date[],
  today date,
  open_yesterday date,
  out current_streak integer,
  out longest_streak integer
)
language plpgsql
immutable
set search_path = ''
as $$
declare
  linked date[];
  day date := today;
  longest_run integer;
begin
  -- Each linked date once; a date after today cannot be linked, so it is ignored.
  select coalesce(array_agg(distinct d), '{}') into linked
  from unnest(done) as d
  where d is not null and d <= today;

  current_streak := 0;
  loop
    if day = any(linked) then
      current_streak := current_streak + 1;
    elsif day = today or day = open_yesterday then
      null; -- still open: it can be linked, so it does not break the chain
    else
      exit;
    end if;
    day := day - 1;
  end loop;

  -- Back-to-back dates share the same (date - its position in date order).
  select coalesce(max(run), 0) into longest_run
  from (
    select count(*)::integer as run
    from (
      select d, d - (row_number() over (order by d))::integer as island
      from unnest(linked) as d
    ) numbered
    group by island
  ) runs;

  longest_streak := greatest(longest_run, current_streak);
end;
$$;

-- The signed-in member's own streaks. Refuses anyone who has not joined.
create or replace function public.my_streaks(
  out current_streak integer,
  out longest_streak integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me public.members := private.require_member();
begin
  select s.current_streak, s.longest_streak
  into current_streak, longest_streak
  from private.streak_counts(
    array(
      select c.card_date from public.daily_cards c
      where c.member_id = me.user_id and c.video_link is not null
    ),
    private.lagos_today(),
    public.yesterday_open()
  ) as s;
end;
$$;

revoke all on function private.streak_counts(date[], date, date) from public, anon, authenticated;
revoke all on function public.my_streaks() from public, anon;
grant execute on function public.my_streaks() to authenticated;

commit;
