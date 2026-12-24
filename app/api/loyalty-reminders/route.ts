import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { shopToday } from '@/lib/loyalty';
import { sendDailyReminders } from '@/lib/loyalty-reminders';

export const dynamic = 'force-dynamic';

const LAST_KEY = 'loyalty_reminder_last';

/**
 * Loyalty-card reminders. Vercel Cron calls this every morning (10 AM IST).
 * Each day it sends, to members who turned reminders on and have not come in
 * this month: "today is your medicine day" on their own date, a follow-up on
 * the 11th, and a streak warning on the 27th (rules: `reminderFor` in
 * lib/loyalty.ts). It sends at most once per shop day.
 *
 * Same auth as /api/digest: `Authorization: Bearer <CRON_SECRET>` from Vercel
 * Cron, or `?key=<CRON_SECRET>` to try it by hand. By hand you can add:
 *   &dry=1    count who would be reminded today, send nothing
 *   &force=1  send today's reminders again even if they already went out
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: 'CRON_SECRET is not set on the server.' }, { status: 500 });
  }
  const url = new URL(request.url);
  const auth = request.headers.get('authorization') ?? '';
  const bearer = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (bearer !== secret && url.searchParams.get('key') !== secret) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const dry = url.searchParams.get('dry') === '1';
  const force = url.searchParams.get('force') === '1';
  const now = new Date();
  const today = shopToday(now);
  const db = createAdminClient();

  try {
    if (dry) {
      const run = await sendDailyReminders(db, now, { dryRun: true });
      return NextResponse.json({ ok: true, dry: true, today, ...run });
    }

    if (!force) {
      const { data } = await db.from('settings').select('value').eq('key', LAST_KEY).maybeSingle();
      if ((data as { value?: unknown } | null)?.value === today) {
        return NextResponse.json({ ok: true, skipped: 'Already sent today.', today });
      }
      // Marked before sending: if the job is retried half-way through, a few
      // members missing one reminder is better than everyone getting two.
      await db.from('settings').upsert({ key: LAST_KEY, value: today }, { onConflict: 'key' });
    }

    const run = await sendDailyReminders(db, now);
    return NextResponse.json({ ok: true, today, ...run });
  } catch (err) {
    console.error('[loyalty-reminders] failed:', err);
    return NextResponse.json({ ok: false, error: String(err) }, { status: 500 });
  }
}
