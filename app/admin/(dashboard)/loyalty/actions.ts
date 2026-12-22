'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import {
  createCustomer,
  recordVisit,
  redeemReward,
  undoThisMonth,
  unredeemReward,
} from '@/lib/loyalty-server';
import { normaliseCode, toTenDigits, tokenFromScan } from '@/lib/loyalty';

/**
 * Staff-side loyalty actions. Each one checks for a signed-in user and then
 * works through the staff client, so RLS (authenticated only) stays the
 * boundary — the same as every other table in the panel.
 */
async function staffDb() {
  const db = createClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) throw new Error('Not signed in');
  return db;
}

function refresh(id?: string) {
  revalidatePath('/admin/loyalty');
  if (id) revalidatePath(`/admin/loyalty/${id}`);
}

export interface CustomerHit {
  id: string;
  name: string;
  phone: string;
  referral_code: string;
}

/** Phone (any 4+ digits), name or friend code. */
export async function searchCustomers(query: string): Promise<CustomerHit[]> {
  const db = await staffDb();
  const q = query.trim();
  if (q.length < 2) return [];
  const digits = q.replace(/\D/g, '');
  const cols = 'id, name, phone, referral_code';

  let req;
  if (digits.length >= 4 && digits.length === q.replace(/[\s+-]/g, '').length) {
    const ten = toTenDigits(q);
    req = ten
      ? db.from('loyalty_customers').select(cols).eq('phone', ten)
      : db.from('loyalty_customers').select(cols).ilike('phone', `%${digits.slice(-10)}%`);
  } else {
    const code = normaliseCode(q);
    const safe = q.replace(/[%_,()]/g, ' ');
    req = db
      .from('loyalty_customers')
      .select(cols)
      .or(`name.ilike.%${safe}%,referral_code.eq.${code || 'NONE'}`);
  }
  const { data } = await req.order('created_at', { ascending: false }).limit(20);
  return (data as CustomerHit[] | null) ?? [];
}

/** A scanned QR → the customer's id, or null. */
export async function idFromScan(text: string): Promise<string | null> {
  const db = await staffDb();
  const token = tokenFromScan(text);
  if (!token) return null;
  const { data } = await db
    .from('loyalty_customers')
    .select('id')
    .eq('card_token', token)
    .maybeSingle();
  return data?.id ?? null;
}

export async function createCardForCustomer(input: {
  name: string;
  phone: string;
  referrer?: string;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const db = await staffDb();
  const res = await createCustomer(db, {
    name: input.name,
    phone: input.phone,
    source: 'staff',
    referrer: input.referrer?.trim() || null,
  });
  if (!res.ok) {
    if (res.error === 'exists') {
      const ten = toTenDigits(input.phone);
      const { data } = await db
        .from('loyalty_customers')
        .select('id')
        .eq('phone', ten ?? '')
        .maybeSingle();
      return { ok: false, error: data ? `exists:${data.id}` : 'exists' };
    }
    return res;
  }
  refresh();
  return { ok: true, id: res.customer.id };
}

export async function recordVisitAction(id: string, confirmPhone: boolean) {
  const db = await staffDb();
  const res = await recordVisit(db, id, confirmPhone);
  refresh(id);
  return res;
}

export async function undoVisitAction(id: string) {
  const db = await staffDb();
  const res = await undoThisMonth(db, id);
  refresh(id);
  return res;
}

export async function redeemRewardAction(customerId: string, rewardId: string, confirmPhone: boolean) {
  const db = await staffDb();
  const res = await redeemReward(db, rewardId, confirmPhone);
  refresh(customerId);
  return res;
}

export async function unredeemRewardAction(customerId: string, rewardId: string) {
  const db = await staffDb();
  const res = await unredeemReward(db, rewardId);
  refresh(customerId);
  return res;
}
