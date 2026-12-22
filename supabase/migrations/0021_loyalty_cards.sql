-- 0021 — Loyalty & referral phone card.
--
-- Three tables:
--   loyalty_customers  one row per card (one per phone number)
--   loyalty_visits     one row per customer per calendar month (shop time)
--   loyalty_rewards    protein-powder referral rewards
--
-- The rules live in lib/loyalty.ts. Like callback_requests there is NO public
-- policy: the customer-facing card and join pages go through server code that
-- uses the service-role client, so nothing in the browser can read or write
-- these tables directly. Signed-in staff (the admin panel) get full access.
--
-- Written idempotently to match the rest of supabase/migrations.

create table if not exists loyalty_customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  -- Ten bare digits, the same shape callback_requests uses.
  phone text not null unique,
  -- Random, unguessable token in the card link and its QR.
  card_token text not null unique,
  -- Short code friends type or follow, e.g. RAVI4821.
  referral_code text not null unique,
  referred_by uuid references loyalty_customers(id) on delete set null,
  -- Ticked by staff the first time the customer is served, so a card made
  -- with someone else's number can't collect anything.
  phone_confirmed boolean not null default false,
  -- 'counter' | 'staff' | 'referral'
  source text not null default 'counter',
  created_at timestamptz not null default now()
);

create index if not exists loyalty_customers_referred_by_idx
  on loyalty_customers(referred_by);
create index if not exists loyalty_customers_created_idx
  on loyalty_customers(created_at desc);

create table if not exists loyalty_visits (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references loyalty_customers(id) on delete cascade,
  -- First day of the month in Asia/Kolkata.
  visit_month date not null,
  -- 1–14 within the current cycle; 13 and 14 are the 50% months.
  cycle_position smallint not null check (cycle_position between 1 and 14),
  discount_percent smallint not null default 0,
  recorded_at timestamptz not null default now(),
  unique (customer_id, visit_month)
);

create index if not exists loyalty_visits_month_idx on loyalty_visits(visit_month);

create table if not exists loyalty_rewards (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references loyalty_customers(id) on delete cascade,
  -- 'friend_welcome' (60%, the new friend) | 'referral_bonus' (80%, the referrer)
  kind text not null check (kind in ('friend_welcome', 'referral_bonus')),
  percent smallint not null,
  item text not null default 'Protein powder',
  -- For referral_bonus: the friend whose first purchase unlocked it.
  friend_id uuid references loyalty_customers(id) on delete set null,
  -- 'available' | 'redeemed'
  status text not null default 'available' check (status in ('available', 'redeemed')),
  created_at timestamptz not null default now(),
  redeemed_at timestamptz
);

create index if not exists loyalty_rewards_customer_idx
  on loyalty_rewards(customer_id, status);

-- One welcome reward per friend, and one bonus per friend referred.
create unique index if not exists loyalty_rewards_one_welcome
  on loyalty_rewards(customer_id) where kind = 'friend_welcome';
create unique index if not exists loyalty_rewards_one_bonus_per_friend
  on loyalty_rewards(friend_id) where kind = 'referral_bonus';

alter table loyalty_customers enable row level security;
alter table loyalty_visits enable row level security;
alter table loyalty_rewards enable row level security;

drop policy if exists loyalty_customers_admin_all on loyalty_customers;
create policy loyalty_customers_admin_all on loyalty_customers
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists loyalty_visits_admin_all on loyalty_visits;
create policy loyalty_visits_admin_all on loyalty_visits
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists loyalty_rewards_admin_all on loyalty_rewards;
create policy loyalty_rewards_admin_all on loyalty_rewards
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
