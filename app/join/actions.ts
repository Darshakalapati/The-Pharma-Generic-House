'use server';

import { createAdminClient } from '@/lib/supabase/admin';
import { createCustomer } from '@/lib/loyalty-server';

export type JoinResult =
  | { ok: true; token: string }
  | { ok: false; error: 'invalidName' | 'invalidPhone' | 'exists' | 'badReferrer' | 'failed' };

/**
 * Customer signs up from the counter QR or a friend's invite link. Written
 * with the service-role client: the loyalty tables have no public policy.
 */
export async function joinLoyalty(input: {
  name: string;
  phone: string;
  ref?: string | null;
  website?: string;
}): Promise<JoinResult> {
  // Honeypot: real people never see or fill this field.
  if (input.website && input.website.trim() !== '') return { ok: false, error: 'failed' };

  const result = await createCustomer(createAdminClient(), {
    name: String(input.name ?? ''),
    phone: String(input.phone ?? ''),
    source: 'counter',
    referrer: input.ref ? String(input.ref) : null,
  });
  if (result.ok) return { ok: true, token: result.customer.card_token };
  const known = ['invalidName', 'invalidPhone', 'exists', 'badReferrer'] as const;
  return {
    ok: false,
    error: (known as readonly string[]).includes(result.error)
      ? (result.error as (typeof known)[number])
      : 'failed',
  };
}
