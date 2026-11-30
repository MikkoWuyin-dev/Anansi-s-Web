-- Anansi's Web v2, Phase 10: two tabs joining at once (spec 0014, AC-60)
--
-- join_challenge() looks for the caller's member row, and inserts one if it
-- finds none. When two tabs sign in for the very first time at the same
-- moment, both can find none; the second insert then hit a unique key and
-- the screen said "Can't reach the challenge" until "Try again". Now the
-- insert skips a row that already exists for this user, and the function
-- reads back the row the other tab made. Nothing else changes: the same
-- checks, refusals, grants and stored values.
--
-- Run once, after 20261130150000_streaks.sql. Running it again is safe: it
-- replaces the function with the same one. `create or replace` keeps the
-- existing grants (authenticated only).

begin;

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
  -- No target: a second tab can clash on the user id or on the email (both
  -- unique), and Postgres raises on any unique index that isn't the target.
  on conflict do nothing
  returning * into me;

  if not found then
    -- Another tab joined first and has committed: a new statement sees it.
    select * into me from public.members where user_id = auth.uid();

    if not found then
      -- The clash was someone else's row (the email taken by another
      -- account): never return an empty member.
      raise exception 'anansi:not_invited'
        using errcode = 'P0001', detail = 'Rule 1: this invite already belongs to another account.';
    end if;
  end if;

  return me;
end;
$$;

commit;
