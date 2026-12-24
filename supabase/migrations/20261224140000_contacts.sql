-- People who ticked the consent box when they finished a card. id is random, made in their browser, and is what lets that browser delete the row.
create table public.contacts (
  id text primary key, name text not null, email text not null, phone text not null, design text not null, lang text not null, paid boolean not null,
  agreed_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.contacts enable row level security;
revoke all on public.contacts from anon, authenticated;
grant select, insert, update, delete on public.contacts to service_role;
-- 3000 new people a day is the ceiling against junk.
create function public.save_contact(contact_id text, contact_name text, contact_email text, contact_phone text, card_design text, card_lang text, card_paid boolean) returns void language sql set search_path = '' as $$
  delete from public.contacts where updated_at < now() - interval '2 years';
  insert into public.contacts as c (id, name, email, phone, design, lang, paid)
  select contact_id, contact_name, contact_email, contact_phone, card_design, card_lang, card_paid
  where exists (select 1 from public.contacts where id = contact_id) or (select count(*) from public.contacts where agreed_at > now() - interval '1 day') < 3000
  on conflict (id) do update set name = excluded.name, email = excluded.email, phone = excluded.phone, design = excluded.design, lang = excluded.lang, paid = excluded.paid, updated_at = now();
$$;
create function public.forget_contact(contact_id text) returns void language sql set search_path = '' as $$ delete from public.contacts where id = contact_id; $$;
revoke execute on function public.save_contact(text, text, text, text, text, text, boolean), public.forget_contact(text) from public, anon, authenticated;
grant execute on function public.save_contact(text, text, text, text, text, text, boolean), public.forget_contact(text) to service_role;
