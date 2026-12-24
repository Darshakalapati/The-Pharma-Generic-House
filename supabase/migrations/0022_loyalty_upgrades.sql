-- 0022 — Loyalty card upgrades: monthly reminders and member offers.
--
--   loyalty_push_subscriptions  one row per phone that turned on reminders
--                               from a customer's card
--   loyalty_offers              offers shown on every member's card, edited
--                               from /admin/loyalty/offers
--   settings.loyalty_reminder_last   the shop date (YYYY-MM-DD) reminders
--                               last went out, so a repeated cron call on the
--                               same day sends nothing twice
--
-- Like the other loyalty tables there is NO public policy: the card page and
-- the reminder job use the service-role client on the server. Signed-in staff
-- get full access.
--
-- Written idempotently to match the rest of supabase/migrations.

create table if not exists loyalty_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references loyalty_customers(id) on delete cascade,
  -- The browser's push endpoint; unique so turning reminders on twice on the
  -- same phone updates the row instead of adding another.
  endpoint text not null unique,
  -- { p256dh, auth } exactly as the PushSubscription hands them over.
  keys jsonb not null,
  -- 'en' | 'te' — the language the card was in when reminders were turned on.
  locale text not null default 'en',
  created_at timestamptz not null default now()
);

create index if not exists loyalty_push_subscriptions_customer_idx
  on loyalty_push_subscriptions(customer_id);

create table if not exists loyalty_offers (
  id uuid primary key default gen_random_uuid(),
  title_en text not null,
  title_te text,
  body_en text,
  body_te text,
  is_active boolean not null default true,
  -- Optional last day (shop time) the offer shows. Null = until switched off.
  ends_on date,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table loyalty_push_subscriptions enable row level security;
alter table loyalty_offers enable row level security;

drop policy if exists loyalty_push_subscriptions_admin_all on loyalty_push_subscriptions;
create policy loyalty_push_subscriptions_admin_all on loyalty_push_subscriptions
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists loyalty_offers_admin_all on loyalty_offers;
create policy loyalty_offers_admin_all on loyalty_offers
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

insert into settings (key, value) values ('loyalty_reminder_last', '""'::jsonb)
on conflict (key) do nothing;
