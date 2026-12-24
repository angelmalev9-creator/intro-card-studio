-- Signing keys for Apple and Google Wallet. Only the wallet function (service role) can read them.
create table public.wallet_keys (
  id text primary key check (id in ('apple', 'google')),
  private_key text not null,
  cert text,        -- Apple: the Pass Type ID certificate. Google: the self-signed certificate uploaded to the service account.
  chain text,       -- Apple: the WWDR intermediate that issued cert.
  issuer_id text,   -- Google Wallet issuer.
  account text,     -- Google service account email.
  created_at timestamptz not null default now()
);
alter table public.wallet_keys enable row level security;
revoke all on public.wallet_keys from anon, authenticated;
grant select, insert, update on public.wallet_keys to service_role;
