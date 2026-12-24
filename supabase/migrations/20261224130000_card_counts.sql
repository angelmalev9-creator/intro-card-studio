-- How many cards were finished each day, by design and language. No names, contacts, addresses or ids.
create table public.card_counts (day date not null default current_date, design text not null, lang text not null, paid boolean not null, n int not null default 0, primary key (day, design, lang, paid));
alter table public.card_counts enable row level security;
revoke all on public.card_counts from anon, authenticated;
grant select, insert, update on public.card_counts to service_role;
-- Made-up design names cannot fill the table: a day holds at most 200 rows.
create function public.count_card(card_design text, card_lang text, card_paid boolean) returns void language sql set search_path = '' as $$
  insert into public.card_counts as c (design, lang, paid, n)
  select card_design, card_lang, card_paid, 1 where (select count(*) from public.card_counts where day = current_date) < 200
  on conflict (day, design, lang, paid) do update set n = c.n + 1;
$$;
revoke execute on function public.count_card(text, text, boolean) from public, anon, authenticated;
grant execute on function public.count_card(text, text, boolean) to service_role;
