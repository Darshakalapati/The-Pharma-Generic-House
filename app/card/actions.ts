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
 * Turn on monthly reminders for this card on this phone.
 *
 * The card token in the link is what proves whose card it is — the same
 * secret that opens the card page. Written with the service-role client: the
 * loyalty tables have no public policy.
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
    { onConflict: 'endpoint' }
  );
  if (error) console.error('[card] could not save reminder subscription:', error.message);
  return { ok: !error };
}

/** Turn reminders off for this card on this phone. */
export async function removeCardReminder(input: { token: string; endpoint: string }): Promise<{ ok: boolean }> {
  const id = await customerId(input.token);
  if (!id) return { ok: false };
  const { error } = await createAdminClient()
    .from('loyalty_push_subscriptions')
    .delete()
    .eq('customer_id', id)
    .eq('endpoint', String(input.endpoint ?? ''));
  return { ok: !error };
}
