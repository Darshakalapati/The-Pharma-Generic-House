'use server';

import { createAdminClient } from '@/lib/supabase/admin';

const TOKEN = /^[A-Za-z0-9_-]{16,64}$/;
/** A member's phones, tablets and a spare: more than this is not a person. */
const MAX_DEVICES = 5;

async function customerId(token: string): Promise<string | null> {
  if (!TOKEN.test(token ?? '')) return null;
  const { data } = await createAdminClient()
    .from('loyalty_customers')
    .select('id')
    .eq('card_token', token)
    .maybeSingle();
  return (data as { id: string } | null)?.id ?? null;
}

/**
 * Does this card have reminders on for this phone?
 *
 * A phone can hold several family cards, each with its own reminders, so the
 * browser having a push subscription is not enough to say this card is on.
 */
export async function cardReminderStatus(input: { token: string; endpoint: string }): Promise<{ on: boolean }> {
  const id = await customerId(input.token);
  const endpoint = String(input.endpoint ?? '');
  if (!id || !endpoint) return { on: false };
  const { data } = await createAdminClient()
    .from('loyalty_push_subscriptions')
    .select('id')
    .eq('customer_id', id)
    .eq('endpoint', endpoint)
    .limit(1);
  return { on: ((data as { id: string }[] | null) ?? []).length > 0 };
}

/**
 * Turn on monthly reminders for this card on this phone.
 *
 * The card token in the link is what proves whose card it is — the same
 * secret that opens the card page. Written with the service-role client: the
 * loyalty tables have no public policy.
 *
 * One row per card per phone (migration 0023): turning reminders on for a
 * second card on the same phone leaves the first card's reminders alone.
 */
export async function saveCardReminder(input: {
  token: string;
  endpoint: string;
  keys: { p256dh: string; auth: string };
  locale: string;
}): Promise<{ ok: boolean }> {
  const id = await customerId(input.token);
  if (!id) return { ok: false };

  const endpoint = String(input.endpoint ?? '');
  const p256dh = String(input.keys?.p256dh ?? '');
  const auth = String(input.keys?.auth ?? '');
  if (!/^https:\/\/[^\s]{10,1000}$/.test(endpoint) || !p256dh || !auth || p256dh.length > 300 || auth.length > 100) {
    return { ok: false };
  }

  const db = createAdminClient();
  const { data: existing } = await db
    .from('loyalty_push_subscriptions')
    .select('id, endpoint')
    .eq('customer_id', id)
    .order('created_at', { ascending: true });
  const rows = (existing as { id: string; endpoint: string }[] | null) ?? [];
  if (!rows.some((r) => r.endpoint === endpoint) && rows.length >= MAX_DEVICES) {
    // Make room by dropping the oldest phone.
    await db.from('loyalty_push_subscriptions').delete().eq('id', rows[0].id);
  }

  const { error } = await db.from('loyalty_push_subscriptions').upsert(
    {
      customer_id: id,
      endpoint,
      keys: { p256dh, auth },
      locale: input.locale === 'te' ? 'te' : 'en',
    },
    { onConflict: 'customer_id,endpoint' }
  );
  if (error) console.error('[card] could not save reminder subscription:', error.message);
  return { ok: !error };
}

/**
 * Turn reminders off for this card on this phone.
 *
 * `others` is how many other cards still have reminders on for the same
 * phone; the phone's own subscription must be kept while that is above 0.
 */
export async function removeCardReminder(input: {
  token: string;
  endpoint: string;
}): Promise<{ ok: boolean; others: number }> {
  const id = await customerId(input.token);
  const endpoint = String(input.endpoint ?? '');
  // When in doubt, report 1 so the caller never drops a phone's subscription
  // that another card may still be using.
  if (!id || !endpoint) return { ok: false, others: 1 };
  const db = createAdminClient();
  const { error } = await db
    .from('loyalty_push_subscriptions')
    .delete()
    .eq('customer_id', id)
    .eq('endpoint', endpoint);
  if (error) return { ok: false, others: 1 };
  const { count, error: countError } = await db
    .from('loyalty_push_subscriptions')
    .select('id', { count: 'exact', head: true })
    .eq('endpoint', endpoint);
  return { ok: true, others: countError ? 1 : (count ?? 0) };
}
