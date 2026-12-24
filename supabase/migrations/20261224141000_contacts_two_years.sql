-- The privacy text promises that a contact is gone two years after its last change.
create extension if not exists pg_cron;
select cron.schedule('contacts-two-years', '17 3 * * *', $$delete from public.contacts where updated_at < now() - interval '2 years'$$);
