import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { sendEmail, sendTelegram, sendWebPush } from '@/lib/notify';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

/* ------------------------------------------------------------------ */
/* Dates, in shop time                                                 */
/* ------------------------------------------------------------------ */

/** Today in Asia/Kolkata as YYYY-MM-DD (en-CA formats exactly that way). */
function istToday(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

function istDayIndex(now = new Date()): number {
  const wd = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
  }).format(now);
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(wd);
}

/** Shift an IST calendar date by whole days, staying on the calendar. */
function shiftIso(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const base = new Date(Date.UTC(y, m - 1, d));
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}

/** The coming Sunday, or today when today is Sunday. */
function comingSunday(now = new Date()): string {
  const day = istDayIndex(now);
  return shiftIso(istToday(now), day === 0 ? 0 : 7 - day);
}

function time12(time: string): string {
  const [h, m] = String(time ?? '').split(':');
  const hh = parseInt(h, 10);
  const mm = parseInt(m ?? '0', 10);
  if (Number.isNaN(hh)) return time;
  const period = hh >= 12 ? 'PM' : 'AM';
  const hour = hh % 12 === 0 ? 12 : hh % 12;
  return `${hour}:${String(mm).padStart(2, '0')} ${period}`;
}

/* ------------------------------------------------------------------ */

/**
 * Daily 9 AM IST digest.
 *
 * Vercel Cron sends `Authorization: Bearer <CRON_SECRET>`; `?key=` is there so
 * the shop can trigger one by hand from a browser to check the wiring.
 *
 * Always sends, even on a quiet day: a digest that only arrives when there is
 * news is indistinguishable from a digest that has silently broken.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: 'CRON_SECRET is not set on the server.' }, { status: 500 });
  }

  const auth = request.headers.get('authorization') ?? '';
  const bearer = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  const key = new URL(request.url).searchParams.get('key') ?? '';
  if (bearer !== secret && key !== secret) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const now = new Date();
  const todayIso = istToday(now);
  const yesterdayIso = shiftIso(todayIso, -1);
  const sundayIso = comingSunday(now);

  const lines: string[] = [];
  let itemCount = 0;
  let unreadable = false;
  /** Refill reminders listed in this digest, marked once it has gone out. */
  let refillIds: string[] = [];

  try {
    const admin = createAdminClient();

    const [appts, callbacks, enquiries, messages, sundayTests, refills] = await Promise.all([
      admin
        .from('appointments')
        .select('patient_name, preferred_time, doctor:doctors(name)')
        .eq('preferred_date', todayIso)
        .in('status', ['pending', 'confirmed'])
        .order('preferred_time', { ascending: true }),
      admin
        .from('callback_requests')
        .select('phone')
        .eq('status', 'pending')
        .order('created_at', { ascending: false }),
      admin
        .from('enquiries')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'new')
        .gte('created_at', `${yesterdayIso}T00:00:00+05:30`)
        .lt('created_at', `${todayIso}T00:00:00+05:30`),
      admin
        .from('contact_messages')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'new')
        .gte('created_at', `${yesterdayIso}T00:00:00+05:30`)
        .lt('created_at', `${todayIso}T00:00:00+05:30`),
      admin
        .from('test_bookings')
        .select('patient_name')
        .eq('preferred_date', sundayIso)
        .in('status', ['pending', 'confirmed']),
      // Due today, or due earlier and never listed because that day's digest
      // did not go out.
      admin
        .from('refill_reminders')
        .select('id, name, phone, finish_on, lang')
        .eq('status', 'pending')
        .lte('remind_on', todayIso)
        .order('finish_on', { ascending: true }),
    ]);

    // Supabase resolves with an `error` rather than throwing, so an outage
    // would otherwise read as a genuine quiet day — the one thing this digest
    // must never claim falsely.
    unreadable = [appts, callbacks, enquiries, messages, sundayTests, refills].some((r) => !!r.error);

    const apptRows = (appts.data as { patient_name: string; preferred_time: string; doctor?: { name?: string } }[] | null) ?? [];
    if (apptRows.length > 0) {
      itemCount += apptRows.length;
      lines.push(`🩺 ఈరోజు అపాయింట్‌మెంట్లు · Today (${apptRows.length})`);
      for (const a of apptRows.slice(0, 8)) {
        lines.push(`• ${a.patient_name} — ${a.doctor?.name ?? '—'} · ${time12(a.preferred_time)}`);
      }
      if (apptRows.length > 8) lines.push(`… +${apptRows.length - 8} more`);
    }

    const cbRows = (callbacks.data as { phone: string }[] | null) ?? [];
    if (cbRows.length > 0) {
      itemCount += cbRows.length;
      lines.push('');
      lines.push(`📞 కాల్‌బ్యాక్‌లు · Callbacks waiting (${cbRows.length})`);
      for (const c of cbRows.slice(0, 8)) lines.push(`• +91${c.phone}`);
      if (cbRows.length > 8) lines.push(`… +${cbRows.length - 8} more`);
    }

    const enqCount = enquiries.count ?? 0;
    const msgCount = messages.count ?? 0;
    if (enqCount > 0 || msgCount > 0) {
      itemCount += enqCount + msgCount;
      lines.push('');
      lines.push(`🛒 నిన్నటివి · Yesterday — enquiries ${enqCount}, messages ${msgCount}`);
    }

    const testRows = (sundayTests.data as { patient_name: string }[] | null) ?? [];
    if (testRows.length > 0) {
      itemCount += testRows.length;
      lines.push('');
      lines.push(`🧪 ఆదివారం టెస్టులు · This Sunday ${sundayIso} (${testRows.length})`);
      for (const t of testRows.slice(0, 8)) lines.push(`• ${t.patient_name}`);
      if (testRows.length > 8) lines.push(`… +${testRows.length - 8} more`);
    }

    const refillRows =
      (refills.data as { id: string; name: string; phone: string; finish_on: string; lang: string }[] | null) ?? [];
    if (refillRows.length > 0) {
      itemCount += refillRows.length;
      refillIds = refillRows.map((r) => r.id);
      lines.push('');
      lines.push(`💊 ఈరోజు కాల్ చేయాల్సిన రీఫిల్ రిమైండర్లు · Refill reminders to call today (${refillRows.length})`);
      // Every one is listed: each is a customer waiting for a call, and a
      // "+3 more" would be three people nobody rings.
      for (const r of refillRows) {
        const [, m, d] = r.finish_on.split('-').map(Number);
        const month = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1];
        const speak = r.lang === 'te' ? ' · తెలుగు' : '';
        lines.push(`• ${r.name} — +91${r.phone} · మందులు అయిపోయే తేదీ / finishes ${d} ${month}${speak}`);
      }
    }
  } catch (err) {
    console.error('[digest] Could not read the database:', err);
    unreadable = true;
  }

  if (unreadable) {
    lines.unshift('⚠️ డేటాబేస్ చదవలేకపోయాం · Could not read the database — this list may be incomplete.', '');
  }

  const header = `📋 <b>రోజువారీ సారాంశం · Daily digest</b>\n${todayIso} · 9 AM IST`;
  const bodyText = lines.length > 0 ? lines.join('\n') : 'All quiet. అంతా ప్రశాంతం.';
  const telegramText = `${header}\n\n${bodyText}`;

  const html = `<p style="font-family:sans-serif;white-space:pre-wrap">${bodyText
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')}</p>`;

  const pushBody = unreadable
    ? 'Could not read the database.'
    : itemCount > 0
      ? `${itemCount} item(s) need you today.`
      : 'All quiet. అంతా ప్రశాంతం.';

  console.log(`[digest] ${todayIso}\n${telegramText}`);

  const results = await Promise.all([
    sendEmail(`Daily digest — ${todayIso}`, html),
    sendTelegram(telegramText),
    sendWebPush(`Daily digest — ${todayIso}`, pushBody),
  ]);

  // A reminder counts as given only when the digest reached the shop on some
  // channel. Otherwise it stays pending and tomorrow's digest lists it again.
  if (refillIds.length > 0 && results.some((r) => r.ok)) {
    try {
      const { error } = await createAdminClient()
        .from('refill_reminders')
        .update({ status: 'reminded', reminded_at: now.toISOString() })
        .in('id', refillIds);
      if (error) console.error('[digest] Could not mark refill reminders as reminded:', error.message);
    } catch (err) {
      console.error('[digest] Could not mark refill reminders as reminded:', err);
    }
  }

  return NextResponse.json({ date: todayIso, items: itemCount, unreadable, channels: results });
}
