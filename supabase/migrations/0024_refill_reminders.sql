-- 0024 — Refill reminders.
--
-- A visitor on the home page leaves a name, a phone number and the day their
-- regular medicines finish, and ticks a box agreeing to be contacted about it.
-- The shop is told at once, and again in the 9 AM digest on the day it should
-- call (three days before the medicines finish).
--
-- Like callback_requests (0017) there is NO public policy. Rows are written by
-- the submitRefillReminder server action and read by the daily digest, both
-- with the service-role client. Unlike 0017 there is no "authenticated" policy
-- either: nothing in the admin panel reads this table yet, so nothing but the
-- service role needs to.
--
-- Written idempotently to match the rest of supabase/migrations.

create table if not exists refill_reminders (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  -- Ten bare digits, the same shape callback_requests uses.
  phone text not null,
  -- The day the visitor said their medicines finish.
  finish_on date not null,
  -- The day the shop should call: three days before, or the day the request
  -- was made when that has already passed.
  remind_on date not null,
  -- The language the form was filled in, 'en' or 'te', so the shop knows
  -- which to speak.
  lang text not null default 'en',
  -- 'pending' | 'reminded' | 'closed'
  status text not null default 'pending',
  -- When the daily digest listed it for the shop.
  reminded_at timestamptz,
  created_at timestamptz not null default now()
);

-- The digest asks for pending rows that are due; the server action looks up
-- one phone's recent rows to dedupe.
create index if not exists refill_reminders_due_idx
  on refill_reminders(status, remind_on);
create index if not exists refill_reminders_phone_created_idx
  on refill_reminders(phone, created_at desc);

alter table refill_reminders enable row level security;
