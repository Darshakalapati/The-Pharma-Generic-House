import Link from 'next/link';
import { Printer } from 'lucide-react';
import { PageHeader } from '@/components/admin/page-header';
import { LoyaltyConsole } from '@/components/admin/loyalty-console';
import { createClient } from '@/lib/supabase/server';
import { formatPhone, shopMonth, type LoyaltyCustomer } from '@/lib/loyalty';
import { formatDate } from '@/lib/utils';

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
          <Link
            href="/admin/loyalty-poster"
            target="_blank"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-brand-line bg-white px-4 text-sm font-medium text-brand-ink hover:bg-brand-cream-warm"
          >
            <Printer className="h-4 w-4" /> Counter QR poster
          </Link>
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
