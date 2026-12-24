import Link from 'next/link';
import { BellRing, MessageCircle, Printer, Tag } from 'lucide-react';
import { PageHeader } from '@/components/admin/page-header';
import { LoyaltyConsole } from '@/components/admin/loyalty-console';
import { createClient } from '@/lib/supabase/server';
import {
  LOYALTY_DISCOUNT_PERCENT,
  FOLLOW_UP_DAY,
  STREAK_DAY,
  cardPath,
  formatMonth,
  formatPhone,
  lastDayOfMonth,
  reminderWhatsAppText,
  shopMonth,
  type DueMember,
  type LoyaltyCustomer,
  type TodayMember,
} from '@/lib/loyalty';
import { membersDue, membersToRemindToday } from '@/lib/loyalty-server';
import { staffReminderText } from '@/lib/loyalty-reminders';
import { requestOrigin } from '@/lib/request-origin';
import { formatDate, whatsappLink } from '@/lib/utils';

export const metadata = { title: 'Loyalty cards' };
export const dynamic = 'force-dynamic';

export default async function AdminLoyaltyPage() {
  const supabase = createClient();
  const month = shopMonth();

  const [cards, visitsThisMonth, discountsThisMonth, rewardsWaiting, recent] = await Promise.all([
    supabase.from('loyalty_customers').select('id', { count: 'exact', head: true }),
    supabase.from('loyalty_visits').select('id', { count: 'exact', head: true }).eq('visit_month', month),
    supabase
      .from('loyalty_visits')
      .select('id', { count: 'exact', head: true })
      .eq('visit_month', month)
      .gt('discount_percent', 0),
    supabase.from('loyalty_rewards').select('id', { count: 'exact', head: true }).eq('status', 'available'),
    supabase
      .from('loyalty_customers')
      .select('id, name, phone, referral_code, source, created_at')
      .order('created_at', { ascending: false })
      .limit(25),
  ]);

  const tableMissing = cards.error?.code === '42P01';

  // Members with a streak at stake: came in last month, not yet this month.
  let due: DueMember[] = [];
  // Everyone due a reminder today (their medicine day, the 11th, the 27th).
  let today: TodayMember[] = [];
  let remindersOn = 0;
  if (!tableMissing) {
    try {
      today = await membersToRemindToday(supabase);
    } catch (err) {
      console.error("[admin/loyalty] could not load today's reminders:", err);
    }
    try {
      due = await membersDue(supabase);
      const { data: subs } = await supabase.from('loyalty_push_subscriptions').select('customer_id');
      remindersOn = new Set(((subs as { customer_id: string }[] | null) ?? []).map((r) => r.customer_id)).size;
    } catch (err) {
      console.error('[admin/loyalty] could not load the reminder list:', err);
    }
  }
  const origin = requestOrigin();
  const DUE_SHOWN = 60;
  const todayToSend = today.filter((m) => !m.onPhone).length;
  const todayWhy: Record<TodayMember['kind'], string> = {
    own_day: 'Medicine day today',
    day11: 'Not come in yet this month',
    streak: 'Streak ends this month',
  };

  const stats = [
    { label: 'Cards', value: cards.count ?? 0 },
    { label: 'Visits this month', value: visitsThisMonth.count ?? 0 },
    { label: '50% visits this month', value: discountsThisMonth.count ?? 0 },
    { label: 'Protein rewards waiting', value: rewardsWaiting.count ?? 0 },
  ];

  const rows = (recent.data as Pick<LoyaltyCustomer, 'id' | 'name' | 'phone' | 'referral_code' | 'source' | 'created_at'>[] | null) ?? [];
  const sourceLabel: Record<string, string> = {
    counter: 'Counter QR',
    staff: 'Staff',
    referral: 'Friend invite',
  };

  return (
    <div>
      <PageHeader
        title="Loyalty cards"
        description="Scan a customer's card each month. 12 months in a row, then 2 months at 50% off. Friends invited get protein powder rewards."
        actions={
          <>
          <Link
            href="/admin/loyalty/offers"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-brand-line bg-white px-4 text-sm font-medium text-brand-ink hover:bg-brand-cream-warm"
          >
            <Tag className="h-4 w-4" /> Card offers
          </Link>
          <Link
            href="/admin/loyalty-poster"
            target="_blank"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-brand-line bg-white px-4 text-sm font-medium text-brand-ink hover:bg-brand-cream-warm"
          >
            <Printer className="h-4 w-4" /> Counter QR poster
          </Link>
          </>
        }
      />

      {tableMissing ? (
        <p className="rounded-xl border border-warning bg-warning/10 p-4 text-sm text-brand-ink">
          The loyalty tables are not in the database yet. Run{' '}
          <code>supabase/migrations/0021_loyalty_cards.sql</code> in the Supabase SQL editor.
        </p>
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="rounded-2xl border border-brand-line bg-white p-4 shadow-soft">
                <p className="text-xs font-medium uppercase tracking-wider text-brand-muted">{s.label}</p>
                <p className="mt-1 font-serif text-3xl font-semibold text-brand-ink tabular-nums">{s.value}</p>
              </div>
            ))}
          </div>

          <LoyaltyConsole />

          {today.length > 0 && (
            <section className="mt-8">
              <h2 className="mb-1 font-serif text-lg font-semibold text-brand-ink">
                To remind today<span className="ml-2 text-brand-muted">({today.length})</span>
              </h2>
              <p className="mb-3 text-sm text-brand-muted">
                {todayToSend === 0
                  ? 'All of these members have reminders on, so their phones were notified at 10 AM.'
                  : 'Tap WhatsApp to send today’s reminder from the shop phone. Members marked “Notified on phone” already got it at 10 AM.'}
              </p>
              <ul className="divide-y divide-brand-line overflow-hidden rounded-2xl border border-brand-line bg-white">
                {today.slice(0, DUE_SHOWN).map((m) => (
                  <li key={m.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
                    <Link href={`/admin/loyalty/${m.id}`} className="min-w-0 flex-1 hover:underline">
                      <span className="block truncate text-sm font-medium text-brand-ink">{m.name}</span>
                      <span className="block text-xs text-brand-muted">
                        {formatPhone(m.phone)} · {todayWhy[m.kind]}
                        {m.discount > 0 ? ` · ${LOYALTY_DISCOUNT_PERCENT}% month` : ''}
                      </span>
                    </Link>
                    {m.onPhone && (
                      <span className="inline-flex shrink-0 items-center gap-1 text-xs text-brand-muted">
                        <BellRing className="h-3.5 w-3.5" /> Notified on phone
                      </span>
                    )}
                    <a
                      href={whatsappLink(
                        `91${m.phone}`,
                        staffReminderText(m, m.name, month, `${origin}${cardPath(m.card_token)}`)
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={
                        m.onPhone
                          ? 'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-brand-line bg-white px-3 text-xs font-medium text-brand-ink hover:bg-brand-cream-warm'
                          : 'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[#25D366] px-3 text-xs font-medium text-white hover:bg-[#1ebe5b]'
                      }
                    >
                      <MessageCircle className="h-4 w-4" /> Remind
                    </a>
                  </li>
                ))}
              </ul>
              {today.length > DUE_SHOWN && (
                <p className="mt-2 text-xs text-brand-muted">
                  Showing {DUE_SHOWN} of {today.length}.
                </p>
              )}
            </section>
          )}

          <section className="mt-8">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 className="font-serif text-lg font-semibold text-brand-ink">
                Not visited yet in {formatMonth(month)}
                {due.length > 0 && <span className="ml-2 text-brand-muted">({due.length})</span>}
              </h2>
              <p className="text-xs text-brand-muted">
                {remindersOn} {remindersOn === 1 ? 'member has' : 'members have'} phone reminders on ·
                sent on their own medicine day, the {FOLLOW_UP_DAY}th and the {STREAK_DAY}th
              </p>
            </div>
            {due.length === 0 ? (
              <p className="rounded-2xl border border-brand-line bg-white p-5 text-sm text-brand-muted">
                Nobody is waiting. Everyone who came in last month has already come in this month.
              </p>
            ) : (
              <>
                <p className="mb-3 text-sm text-brand-muted">
                  These members came in last month. If they miss {formatMonth(month)}, their count goes
                  back to the start. Tap WhatsApp to send a reminder from the shop phone.
                </p>
                <ul className="divide-y divide-brand-line overflow-hidden rounded-2xl border border-brand-line bg-white">
                  {due.slice(0, DUE_SHOWN).map((m) => (
                    <li key={m.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
                      <Link href={`/admin/loyalty/${m.id}`} className="min-w-0 flex-1 hover:underline">
                        <span className="block truncate text-sm font-medium text-brand-ink">{m.name}</span>
                        <span className="block text-xs text-brand-muted">
                          {formatPhone(m.phone)} · Month {m.position} waiting
                          {m.discount > 0 ? ` · ${LOYALTY_DISCOUNT_PERCENT}% month` : ''}
                        </span>
                      </Link>
                      <a
                        href={whatsappLink(
                          `91${m.phone}`,
                          reminderWhatsAppText(m.name, m.position, month, `${origin}${cardPath(m.card_token)}`)
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[#25D366] px-3 text-xs font-medium text-white hover:bg-[#1ebe5b]"
                      >
                        <MessageCircle className="h-4 w-4" /> Remind
                      </a>
                    </li>
                  ))}
                </ul>
                {due.length > DUE_SHOWN && (
                  <p className="mt-2 text-xs text-brand-muted">
                    Showing the {DUE_SHOWN} longest streaks of {due.length}. Last day to visit:{' '}
                    {lastDayOfMonth(month)} {formatMonth(month)}.
                  </p>
                )}
              </>
            )}
          </section>

          <section className="mt-8">
            <h2 className="mb-3 font-serif text-lg font-semibold text-brand-ink">Newest cards</h2>
            {rows.length === 0 ? (
              <p className="text-sm text-brand-muted">No cards yet.</p>
            ) : (
              <ul className="divide-y divide-brand-line overflow-hidden rounded-2xl border border-brand-line bg-white">
                {rows.map((r) => (
                  <li key={r.id}>
                    <Link
                      href={`/admin/loyalty/${r.id}`}
                      className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 text-sm hover:bg-brand-cream-warm"
                    >
                      <span className="font-medium text-brand-ink">{r.name}</span>
                      <span className="text-brand-muted">
                        {formatPhone(r.phone)} · {r.referral_code} · {sourceLabel[r.source] ?? r.source} ·{' '}
                        {formatDate(r.created_at)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
