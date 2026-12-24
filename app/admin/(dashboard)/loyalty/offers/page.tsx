import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { PageHeader } from '@/components/admin/page-header';
import { LoyaltyOffersManager } from '@/components/admin/loyalty-offers-manager';
import { createClient } from '@/lib/supabase/server';
import { shopToday, type LoyaltyOffer } from '@/lib/loyalty';

export const metadata = { title: 'Card offers' };
export const dynamic = 'force-dynamic';

export default async function AdminLoyaltyOffersPage() {
  const { data, error } = await createClient()
    .from('loyalty_offers')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });

  return (
    <div className="max-w-4xl">
      <Link
        href="/admin/loyalty"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand-muted hover:text-brand-ink"
      >
        <ArrowLeft className="h-4 w-4" /> Loyalty cards
      </Link>
      <PageHeader
        title="Card offers"
        description="Offers that show on every member's loyalty card. Switch one on and all members see it the next time they open their card."
      />
      {error?.code === '42P01' ? (
        <p className="rounded-xl border border-warning bg-warning/10 p-4 text-sm text-brand-ink">
          The offers table is not in the database yet. Run{' '}
          <code>supabase/migrations/0022_loyalty_upgrades.sql</code> in the Supabase SQL editor.
        </p>
      ) : (
        <LoyaltyOffersManager offers={(data as LoyaltyOffer[] | null) ?? []} today={shopToday()} />
      )}
    </div>
  );
}
