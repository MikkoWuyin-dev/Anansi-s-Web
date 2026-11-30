-- Anansi's Web v2, Phase 7: is yesterday still open? (spec 0014, AC-38)
--
-- Between 00:00 and 06:00 Lagos time a member can still pick, link or edit
-- yesterday's card (rule 11). The app may not read the device clock (rule 12),
-- so it asks here. The 06:00 rule stays in one place: private.link_deadline.
--
-- Read only. Run once, after 20261130090000_v2_schema.sql. Running it again
-- is safe: it replaces the function with the same one.

begin;

create or replace function public.yesterday_open()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select now() < private.link_deadline(private.lagos_today() - 1)
$$;

revoke all on function public.yesterday_open() from public, anon;
grant execute on function public.yesterday_open() to authenticated;

commit;
