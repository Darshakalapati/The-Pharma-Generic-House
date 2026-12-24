-- 0023 — family cards: one phone can hold reminders for more than one card.
--
-- Until now a phone's push endpoint was unique in the table, so turning
-- reminders on for a second card on the same phone (a parent's card, say)
-- moved the phone to that card and silently turned the first one off.
--
-- A phone is now unique PER CARD: the same endpoint may appear once for each
-- card it has reminders on for.
--
-- Order matters when applying this to a live site:
--   1. Step 1 (add the new index) BEFORE the new code is deployed — the old
--      code keeps working with it.
--   2. Step 2 (drop the old rule) AFTER the new code is live — the old code
--      needs that rule for its upsert.
-- Written idempotently to match the rest of supabase/migrations.

-- Step 1
create unique index if not exists loyalty_push_subscriptions_customer_endpoint_key
  on loyalty_push_subscriptions(customer_id, endpoint);

-- Step 2
alter table loyalty_push_subscriptions
  drop constraint if exists loyalty_push_subscriptions_endpoint_key;

create index if not exists loyalty_push_subscriptions_endpoint_idx
  on loyalty_push_subscriptions(endpoint);
