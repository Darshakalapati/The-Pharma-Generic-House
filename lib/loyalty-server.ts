/**
 * Loyalty card reads and writes. Server only — every function takes the
 * Supabase client to use, so the public pages pass the service-role client
 * and the admin panel passes the signed-in staff client.
 *
 * NEVER import this from a client component.
 */

import { randomBytes, randomInt } from 'crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  FRIEND_PERCENT,
  REFERRER_PERCENT,
  REWARD_ITEM,
  codeStem,
  discountForPosition,
  firstName,
  nextPosition,
  normaliseCode,
  shopMonth,
  toTenDigits,
  type CustomerSource,
  type LoyaltyCustomer,
  type LoyaltyReward,
  type LoyaltyVisit,
} from '@/lib/loyalty';

type Db = SupabaseClient;

export interface FriendSummary {
  id: string;
  name: string;
  created_at: string;
  /** The friend has made a first purchase, so the referrer's 80% is unlocked. */
  purchased: boolean;
}

export interface CardData {
  customer: LoyaltyCustomer;
  visits: LoyaltyVisit[];
  rewards: LoyaltyReward[];
  friends: FriendSummary[];
  referrerName: string | null;
}

export type Fail = { ok: false; error: string };

function newToken(): string {
  return randomBytes(18).toString('base64url'); // 24 chars
}

async function uniqueReferralCode(db: Db, name: string): Promise<string> {
  const stem = codeStem(name);
  for (let i = 0; i < 12; i++) {
    const code = `${stem}${randomInt(1000, 10000)}`;
    const { data } = await db
      .from('loyalty_customers')
      .select('id')
      .eq('referral_code', code)
      .maybeSingle();
    if (!data) return code;
  }
  // Twelve collisions on one stem is near impossible; widen to be sure.
  return `${stem}${randomInt(100000, 1000000)}`;
}

export async function findByReferralCode(
  db: Db,
  raw: string
): Promise<Pick<LoyaltyCustomer, 'id' | 'name' | 'referral_code'> | null> {
  const code = normaliseCode(raw);
  if (!code) return null;
  const { data } = await db
    .from('loyalty_customers')
    .select('id, name, referral_code')
    .eq('referral_code', code)
    .maybeSingle();
  return data ?? null;
}

/**
 * Make a new card. Fails with 'exists' when the phone already has one — a
 * friend must be a new number, and one person gets one card.
 */
export async function createCustomer(
  db: Db,
  input: { name: string; phone: string; source: CustomerSource; referrer?: string | null }
): Promise<{ ok: true; customer: LoyaltyCustomer } | Fail> {
  const name = input.name.trim().replace(/\s+/g, ' ');
  if (name.length < 2 || name.length > 80) return { ok: false, error: 'invalidName' };
  const phone = toTenDigits(input.phone);
  if (!phone) return { ok: false, error: 'invalidPhone' };

  const { data: existing } = await db
    .from('loyalty_customers')
    .select('id')
    .eq('phone', phone)
    .maybeSingle();
  if (existing) return { ok: false, error: 'exists' };

  let referredBy: string | null = null;
  if (input.referrer && input.referrer.trim()) {
    // Staff may type the referrer's code or phone number.
    const asPhone = toTenDigits(input.referrer);
    const ref = asPhone
      ? (
          await db
            .from('loyalty_customers')
            .select('id, name, referral_code')
            .eq('phone', asPhone)
            .maybeSingle()
        ).data
      : await findByReferralCode(db, input.referrer);
    if (!ref) return { ok: false, error: 'badReferrer' };
    referredBy = ref.id;
  }

  const referral_code = await uniqueReferralCode(db, name);
  const { data, error } = await db
    .from('loyalty_customers')
    .insert({
      name,
      phone,
      card_token: newToken(),
      referral_code,
      referred_by: referredBy,
      source: referredBy && input.source === 'counter' ? 'referral' : input.source,
    })
    .select('*')
    .single();
  if (error) {
    // A double tap can race past the lookup above; the unique index catches it.
    if (error.code === '23505') return { ok: false, error: 'exists' };
    return { ok: false, error: error.message };
  }

  const customer = data as LoyaltyCustomer;
  if (referredBy) {
    await db.from('loyalty_rewards').insert({
      customer_id: customer.id,
      kind: 'friend_welcome',
      percent: FRIEND_PERCENT,
      item: REWARD_ITEM,
    });
  }
  return { ok: true, customer };
}

export async function loadCard(
  db: Db,
  by: { token: string } | { id: string }
): Promise<CardData | null> {
  const q = db.from('loyalty_customers').select('*');
  const { data: customer } = await ('token' in by
    ? q.eq('card_token', by.token)
    : q.eq('id', by.id)
  ).maybeSingle();
  if (!customer) return null;
  const c = customer as LoyaltyCustomer;

  const [visits, rewards, friends, referrer] = await Promise.all([
    db
      .from('loyalty_visits')
      .select('*')
      .eq('customer_id', c.id)
      .order('visit_month', { ascending: false }),
    db
      .from('loyalty_rewards')
      .select('*')
      .eq('customer_id', c.id)
      .order('created_at', { ascending: false }),
    db
      .from('loyalty_customers')
      .select('id, name, created_at')
      .eq('referred_by', c.id)
      .order('created_at', { ascending: false }),
    c.referred_by
      ? db.from('loyalty_customers').select('name').eq('id', c.referred_by).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const rewardRows = (rewards.data as LoyaltyReward[] | null) ?? [];
  const unlocked = new Set(
    rewardRows.filter((r) => r.kind === 'referral_bonus' && r.friend_id).map((r) => r.friend_id)
  );

  return {
    customer: c,
    visits: (visits.data as LoyaltyVisit[] | null) ?? [],
    rewards: rewardRows,
    friends: ((friends.data as Omit<FriendSummary, 'purchased'>[] | null) ?? []).map((f) => ({
      ...f,
      purchased: unlocked.has(f.id),
    })),
    referrerName: referrer.data ? firstName((referrer.data as { name: string }).name) : null,
  };
}

/**
 * The friend has made a first purchase: unlock the referrer's 80%. Safe to
 * call more than once — the partial unique index allows one bonus per friend.
 */
async function grantReferralBonus(db: Db, friend: LoyaltyCustomer): Promise<void> {
  if (!friend.referred_by) return;
  const { error } = await db.from('loyalty_rewards').insert({
    customer_id: friend.referred_by,
    kind: 'referral_bonus',
    percent: REFERRER_PERCENT,
    item: REWARD_ITEM,
    friend_id: friend.id,
  });
  if (error && error.code !== '23505') console.error('[loyalty] bonus insert failed:', error);
}

async function ensurePhoneConfirmed(
  db: Db,
  customer: LoyaltyCustomer,
  confirmPhone: boolean
): Promise<Fail | null> {
  if (customer.phone_confirmed) return null;
  if (!confirmPhone) return { ok: false, error: 'confirmPhone' };
  const { error } = await db
    .from('loyalty_customers')
    .update({ phone_confirmed: true })
    .eq('id', customer.id);
  return error ? { ok: false, error: error.message } : null;
}

export interface VisitResult {
  ok: true;
  /** True when this month was already recorded; nothing new was written. */
  already: boolean;
  position: number;
  discount: number;
}

/** Count this month for the customer. One row per month; repeats are no-ops. */
export async function recordVisit(
  db: Db,
  customerId: string,
  confirmPhone: boolean,
  now: Date = new Date()
): Promise<VisitResult | Fail> {
  const { data: row } = await db
    .from('loyalty_customers')
    .select('*')
    .eq('id', customerId)
    .maybeSingle();
  if (!row) return { ok: false, error: 'notFound' };
  const customer = row as LoyaltyCustomer;

  const month = shopMonth(now);
  const { data: visitRows } = await db
    .from('loyalty_visits')
    .select('visit_month, cycle_position')
    .eq('customer_id', customerId)
    .order('visit_month', { ascending: false })
    .limit(2);
  const latest = (visitRows as Pick<LoyaltyVisit, 'visit_month' | 'cycle_position'>[] | null)?.[0] ?? null;

  if (latest && latest.visit_month === month) {
    return {
      ok: true,
      already: true,
      position: latest.cycle_position,
      discount: discountForPosition(latest.cycle_position),
    };
  }

  const fail = await ensurePhoneConfirmed(db, customer, confirmPhone);
  if (fail) return fail;

  const position = nextPosition(latest, month);
  const discount = discountForPosition(position);
  const { error } = await db.from('loyalty_visits').insert({
    customer_id: customerId,
    visit_month: month,
    cycle_position: position,
    discount_percent: discount,
  });
  if (error) {
    if (error.code === '23505') {
      // Two taps at once: the other one wrote it.
      return { ok: true, already: true, position, discount };
    }
    return { ok: false, error: error.message };
  }

  if (!latest) await grantReferralBonus(db, customer);
  return { ok: true, already: false, position, discount };
}

/**
 * Take back this month's visit (staff tapped the wrong card). Only the
 * current month can be undone. If that was the friend's only purchase, the
 * referrer's bonus is taken back too — unless it has already been used.
 */
export async function undoThisMonth(
  db: Db,
  customerId: string,
  now: Date = new Date()
): Promise<{ ok: true; bonusKept: boolean } | Fail> {
  const month = shopMonth(now);
  const { error } = await db
    .from('loyalty_visits')
    .delete()
    .eq('customer_id', customerId)
    .eq('visit_month', month);
  if (error) return { ok: false, error: error.message };

  const [{ count: visitsLeft }, { count: redeemedOwn }] = await Promise.all([
    db
      .from('loyalty_visits')
      .select('id', { count: 'exact', head: true })
      .eq('customer_id', customerId),
    db
      .from('loyalty_rewards')
      .select('id', { count: 'exact', head: true })
      .eq('customer_id', customerId)
      .eq('status', 'redeemed'),
  ]);

  let bonusKept = false;
  if ((visitsLeft ?? 0) === 0 && (redeemedOwn ?? 0) === 0) {
    const { data: bonus } = await db
      .from('loyalty_rewards')
      .select('id, status')
      .eq('kind', 'referral_bonus')
      .eq('friend_id', customerId)
      .maybeSingle();
    if (bonus) {
      if (bonus.status === 'available') {
        await db.from('loyalty_rewards').delete().eq('id', bonus.id);
      } else {
        bonusKept = true;
      }
    }
  }
  return { ok: true, bonusKept };
}

/** Mark a protein-powder reward as used at the counter. */
export async function redeemReward(
  db: Db,
  rewardId: string,
  confirmPhone: boolean
): Promise<{ ok: true } | Fail> {
  const { data: reward } = await db
    .from('loyalty_rewards')
    .select('*')
    .eq('id', rewardId)
    .maybeSingle();
  if (!reward) return { ok: false, error: 'notFound' };
  const r = reward as LoyaltyReward;
  if (r.status === 'redeemed') return { ok: true };

  const { data: row } = await db
    .from('loyalty_customers')
    .select('*')
    .eq('id', r.customer_id)
    .maybeSingle();
  if (!row) return { ok: false, error: 'notFound' };
  const customer = row as LoyaltyCustomer;

  const fail = await ensurePhoneConfirmed(db, customer, confirmPhone);
  if (fail) return fail;

  const { error } = await db
    .from('loyalty_rewards')
    .update({ status: 'redeemed', redeemed_at: new Date().toISOString() })
    .eq('id', rewardId)
    .eq('status', 'available');
  if (error) return { ok: false, error: error.message };

  // The friend buying their protein powder is their first purchase.
  if (r.kind === 'friend_welcome') await grantReferralBonus(db, customer);
  return { ok: true };
}

/** Staff pressed Redeem by mistake. */
export async function unredeemReward(db: Db, rewardId: string): Promise<{ ok: true } | Fail> {
  const { error } = await db
    .from('loyalty_rewards')
    .update({ status: 'available', redeemed_at: null })
    .eq('id', rewardId);
  return error ? { ok: false, error: error.message } : { ok: true };
}
