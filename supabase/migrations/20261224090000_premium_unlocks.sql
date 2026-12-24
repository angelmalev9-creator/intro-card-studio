-- How many devices each Stripe purchase has unlocked. No names and no emails.
create table public.premium_unlocks (session_id text primary key, uses int not null default 0, last_at timestamptz not null default now());
alter table public.premium_unlocks enable row level security;
revoke all on public.premium_unlocks from anon, authenticated;
grant select, insert, update on public.premium_unlocks to service_role;
create function public.count_unlock(session text) returns int language sql set search_path = '' as $$
  insert into public.premium_unlocks as p (session_id, uses) values (session, 1)
  on conflict (session_id) do update set uses = p.uses + 1, last_at = now() returning uses;
$$;
revoke execute on function public.count_unlock(text) from public, anon, authenticated;
grant execute on function public.count_unlock(text) to service_role;
