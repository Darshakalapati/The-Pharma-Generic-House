import { headers } from 'next/headers';
import { SITE_URL } from '@/lib/seo';

/**
 * The origin this request came in on, so links written into cards and QR
 * codes point at the same deployment — the live site in production, the
 * preview URL on a Vercel preview, localhost in development.
 */
export function requestOrigin(): string {
  const h = headers();
  const host = h.get('x-forwarded-host') ?? h.get('host');
  if (!host) return SITE_URL;
  const proto =
    h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https');
  return `${proto}://${host}`;
}
