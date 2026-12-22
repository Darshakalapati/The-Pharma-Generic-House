-- 0021 — Telegram and web-push notification channels.
--
-- Email (Resend) already exists and is configured entirely by env vars. These
-- two new channels need stored state instead:
--
--   push_subscriptions   — one row per phone that has granted notification
--                          permission in the admin PWA
--   telegram_chat_ids    — the chats the bot may message, added from
--                          /admin/settings so nobody has to read JSON
--
-- Every channel stays optional: with nothing configured, submissions still
-- succeed and the server logs one warning per missing channel.
--
-- Written idempotently to match the rest of supabase/migrations.

create table if not exists push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  -- The browser's push endpoint. Unique so re-enabling on the same phone
  -- updates its label rather than piling up duplicate rows.
  endpoint text not null unique,
  -- { p256dh, auth } exactly as the PushSubscription hands them over.
  keys jsonb not null,
  -- "Nanna's phone", so the admin can tell devices apart when removing one.
  label text,
  created_at timestamptz not null default now()
);

alter table push_subscriptions enable row level security;

-- No public policy at all: subscriptions are written by a server action using
-- the service-role client, and read only when a notification goes out.
drop policy if exists push_subscriptions_admin_all on push_subscriptions;
create policy push_subscriptions_admin_all on push_subscriptions
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

-- Telegram recipients. An empty array means "nobody has pressed Start yet",
-- which the settings page reports as an unconfigured channel.
insert into settings (key, value) values ('telegram_chat_ids', '[]'::jsonb)
on conflict (key) do nothing;

-- Which submissions raise an instant alert. Defaults to all five, so the
-- behaviour out of the box matches what email does today.
insert into settings (key, value)
values (
  'notify_instant_events',
  '["callback","appointment","test_booking","enquiry","contact"]'::jsonb
)
on conflict (key) do nothing;
