/**
 * Monthly reminder notifications to members' phones.
 *
 * SERVER ONLY — reads the VAPID private key. Called by the daily cron route,
 * which decides whether today is a reminder day; this module only does the
 * sending.
 *
 * A reminder goes to members who came in last month and have not come in yet
 * this month, on every phone where they turned reminders on from their card.
 */

import { setVapidDetails, sendNotification as sendPush } from 'web-push';
import type { SupabaseClient } from '@supabase/supabase-js';
import { LOYALTY_DISCOUNT_PERCENT, cardPath, lastDayOfMonth, monthName, shopMonth } from '@/lib/loyalty';
import { cardStrings, fill, type CardLocale } from '@/lib/loyalty-i18n';
import { membersDue } from '@/lib/loyalty-server';
import { SHOP_NAME } from '@/lib/constants';

export interface ReminderRun {
  /** Members who have not come in yet this month. */
  due: number;
  /** Of those, how many have reminders turned on (on at least one phone). */
  reachable: number;
  sent: number;
  failed: number;
  /** Subscriptions the browser had thrown away, now deleted. */
  removed: number;
  /** Set when nothing could be sent at all. */
  note?: string;
}

interface StoredSub {
  id: string;
  customer_id: string;
  endpoint: string;
  keys: { p256dh: string; auth: string };
  locale: string;
}

export function reminderBody(position: number, discount: number, month: string, locale: CardLocale): string {
  const s = cardStrings(locale);
  const params = {
    n: position,
    pct: LOYALTY_DISCOUNT_PERCENT,
    day: lastDayOfMonth(month),
    month: monthName(month, locale),
  };
  return fill(discount > 0 ? s.pushDiscount : s.pushDue, params);
}

export async function sendMonthlyReminders(
  db: SupabaseClient,
  now: Date = new Date(),
  opts: { dryRun?: boolean } = {}
): Promise<ReminderRun> {
  const run: ReminderRun = { due: 0, reachable: 0, sent: 0, failed: 0, removed: 0 };
  const month = shopMonth(now);

  const due = await membersDue(db, now);
  run.due = due.length;
  if (due.length === 0) return run;

  const subs: StoredSub[] = [];
  const ids = due.map((m) => m.id);
  for (let i = 0; i < ids.length; i += 200) {
    const { data, error } = await db
      .from('loyalty_push_subscriptions')
      .select('id, customer_id, endpoint, keys, locale')
      .in('customer_id', ids.slice(i, i + 200));
    if (error) throw new Error(error.message);
    subs.push(...((data as StoredSub[] | null) ?? []));
  }
  run.reachable = new Set(subs.map((s) => s.customer_id)).size;
  if (subs.length === 0 || opts.dryRun) return run;

  if (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) {
    run.note = 'VAPID keys are not set, so nothing was sent.';
    return run;
  }
  setVapidDetails(
    process.env.VAPID_SUBJECT || 'mailto:usalapati@yahoo.com',
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );

  const byId = new Map(due.map((m) => [m.id, m]));
  const dead: string[] = [];

  // Small batches: a few hundred members is the realistic ceiling, and this
  // keeps one slow push service from holding every other send open.
  for (let i = 0; i < subs.length; i += 25) {
    await Promise.all(
      subs.slice(i, i + 25).map(async (sub) => {
        const member = byId.get(sub.customer_id);
        if (!member) return;
        const locale: CardLocale = sub.locale === 'te' ? 'te' : 'en';
        const payload = JSON.stringify({
          title: SHOP_NAME,
          body: reminderBody(member.position, member.discount, month, locale),
          url: cardPath(member.card_token),
          tag: 'pgh-card-reminder',
        });
        try {
          await sendPush({ endpoint: sub.endpoint, keys: sub.keys }, payload, { TTL: 60 * 60 * 48 });
          run.sent++;
        } catch (err) {
          const status = (err as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410) dead.push(sub.id);
          else {
            run.failed++;
            console.error('[loyalty-reminders] push failed:', status ?? err);
          }
        }
      })
    );
  }

  if (dead.length > 0) {
    await db.from('loyalty_push_subscriptions').delete().in('id', dead);
    run.removed = dead.length;
  }
  return run;
}
