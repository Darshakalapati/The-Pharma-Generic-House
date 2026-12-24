import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { PageHeader } from '@/components/admin/page-header';
import { LoyaltyCustomerPanel } from '@/components/admin/loyalty-customer-panel';
import { LoyaltyTestReminder } from '@/components/admin/loyalty-test-reminder';
import { StreakMeter } from '@/components/loyalty/streak-meter';
import { createClient } from '@/lib/supabase/server';
import { loadCard } from '@/lib/loyalty-server';
import { orderReadyWhatsAppText } from '@/lib/loyalty-reminders';
import {
  cardLevel,
  cardPath,
  cardStatus,
  cardWhatsAppText,
  firstName,
  formatMonth,
  formatPhone,
} from '@/lib/loyalty';
import { requestOrigin } from '@/lib/request-origin';
import { formatDate, whatsappLink } from '@/lib/utils';

export const metadata = { title: 'Loyalty card' };
export const dynamic = 'force-dynamic';

export default async function AdminLoyaltyCustomerPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { new?: string };
}) {
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) notFound();
  const db = createClient();
  const card = await loadCard(db, { id: params.id });
  if (!card) notFound();

  // Phones with reminders on for this card. If the table is not there yet
  // (migration 0022), this is simply 0.
  const { count: reminderPhones } = await db
    .from('loyalty_push_subscriptions')
    .select('id', { count: 'exact', head: true })
    .eq('customer_id', params.id);

  const { customer, visits, rewards, friends, referrerName } = card;
  const status = cardStatus(visits);
  const levelLabel = { plum: 'Plum', silver: 'Silver', gold: 'Gold' }[cardLevel(status)];
  const cardUrl = `${requestOrigin()}${cardPath(customer.card_token)}`;
  const sendLink = whatsappLink(`91${customer.phone}`, cardWhatsAppText(customer.name, cardUrl));

  return (
    <div className="max-w-4xl">
      <Link
        href="/admin/loyalty"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand-muted hover:text-brand-ink"
      >
        <ArrowLeft className="h-4 w-4" /> All cards
      </Link>
      <PageHeader
        title={customer.name}
        description={`${formatPhone(customer.phone)} · Friend code ${customer.referral_code}${
          referrerName ? ` · Invited by ${referrerName}` : ''
        } · Card since ${formatDate(customer.created_at)} · ${levelLabel} card`}
      />

      <LoyaltyCustomerPanel
        customerId={customer.id}
        customerFirstName={firstName(customer.name)}
        phoneConfirmed={customer.phone_confirmed}
        status={status}
        rewards={rewards}
        sendLink={sendLink}
        cardUrl={cardUrl}
        justCreated={searchParams.new === '1'}
      />

      <LoyaltyTestReminder
        customerId={customer.id}
        phones={reminderPhones ?? 0}
        readyLink={whatsappLink(`91${customer.phone}`, orderReadyWhatsAppText(customer.name))}
      />

      <section className="mt-6 rounded-2xl border border-brand-line bg-white p-5 shadow-soft">
        <h2 className="font-serif text-lg font-semibold text-brand-ink">Months</h2>
        <StreakMeter
          className="mt-4 max-w-md"
          completed={status.state === 'done' ? status.thisMonthPosition : status.completed}
          current={status.thisMonthPosition}
        />
        {visits.length > 0 && (
          <ul className="mt-5 divide-y divide-brand-line text-sm">
            {visits.map((v) => (
              <li key={v.id} className="flex justify-between py-2">
                <span className="text-brand-ink">{formatMonth(v.visit_month)}</span>
                <span className="text-brand-muted">
                  Month {v.cycle_position}
                  {v.discount_percent > 0 ? ` · ${v.discount_percent}% off` : ''}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-6 rounded-2xl border border-brand-line bg-white p-5 shadow-soft">
        <h2 className="font-serif text-lg font-semibold text-brand-ink">Friends invited</h2>
        {friends.length === 0 ? (
          <p className="mt-2 text-sm text-brand-muted">None yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-brand-line text-sm">
            {friends.map((f) => (
              <li key={f.id} className="flex justify-between py-2">
                <Link href={`/admin/loyalty/${f.id}`} className="font-medium text-brand-ink hover:underline">
                  {f.name}
                </Link>
                <span className="text-brand-muted">
                  {f.purchased ? 'Purchased — 80% unlocked' : 'Joined, no purchase yet'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
