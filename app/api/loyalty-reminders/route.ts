import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { REMINDER_DAYS, shopDay, shopToday } from '@/lib/loyalty';
import { sendMonthlyReminders } from '@/lib/loyalty-reminders';

export const dynamic = 'force-dynamic';

const LAST_KEY = 'loyalty_reminder_last';

/**
 * Loyalty-card reminders. Vercel Cron calls this every morning (10 AM IST);
 * it only sends on the reminder days in lib/loyalty.ts (the 20th and 27th,
 * shop time) and at most once per day.
 *
 * Same auth as /api/digest: `Authorization: Bearer <CRON_SECRET>` from Vercel
 * Cron, or `?key=<CRON_SECRET>` to try it by hand. By hand you can add:
 *   &dry=1    count who would be reminded, send nothing
 *   &force=1  send now, whatever the date (still only to members who have
 *             not come in this month)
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
      const run = await sendMonthlyReminders(db, now, { dryRun: true });
      return NextResponse.json({ ok: true, dry: true, today, ...run });
    }

    if (!force) {
      if (!REMINDER_DAYS.includes(shopDay(now))) {
        return NextResponse.json({ ok: true, skipped: 'Not a reminder day.', today });
      }
      const { data } = await db.from('settings').select('value').eq('key', LAST_KEY).maybeSingle();
      if ((data as { value?: unknown } | null)?.value === today) {
        return NextResponse.json({ ok: true, skipped: 'Already sent today.', today });
      }
    }

    const run = await sendMonthlyReminders(db, now);
    if (!force) {
      await db.from('settings').upsert({ key: LAST_KEY, value: today }, { onConflict: 'key' });
    }
    return NextResponse.json({ ok: true, today, ...run });
  } catch (err) {
    console.error('[loyalty-reminders] failed:', err);
    return NextResponse.json({ ok: false, error: String(err) }, { status: 500 });
  }
}
