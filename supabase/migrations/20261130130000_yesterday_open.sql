-- Anansi's Web v2, Phase 7: is yesterday still open? (spec 0014, AC-38)
--
-- Between 00:00 and 06:00 Lagos time a member can still pick, link or edit
-- yesterday's card (rule 11). The app may not read the device clock (rule 12),
-- so it asks here: the answer is yesterday's Lagos date while it is still
-- open, and null after 06:00. Giving the date, not true or false, means the
-- app never pairs it with a "today" read a moment earlier, either side of
-- midnight. The 06:00 rule stays in one place: private.link_deadline.
--
-- Read only. Run once, after 20261130090000_v2_schema.sql. Running it again
-- is safe: it replaces the function with the same one.

begin;

-- An earlier draft returned true or false; Postgres cannot change a
-- function's return type in place, so any copy is dropped first. The grants
-- below are set again either way.
drop function if exists public.yesterday_open();

create or replace function public.yesterday_open()
returns date
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when now() < private.link_deadline(private.lagos_today() - 1) then private.lagos_today() - 1
  end
$$;

revoke all on function public.yesterday_open() from public, anon;
grant execute on function public.yesterday_open() to authenticated;

commit;
