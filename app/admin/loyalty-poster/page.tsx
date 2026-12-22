import type { Metadata } from 'next';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { qrSvg } from '@/lib/qr';
import { requestOrigin } from '@/lib/request-origin';
import { FRIEND_PERCENT, LOYALTY_DISCOUNT_PERCENT, REFERRER_PERCENT, STREAK_MONTHS, joinPath } from '@/lib/loyalty';
import { PrintButton } from './print-button';

export const metadata: Metadata = { title: 'Counter QR poster' };
export const dynamic = 'force-dynamic';

/**
 * A4 poster for the counter: scan → /join. Sits outside the dashboard layout
 * so it prints with no sidebar; middleware still keeps it behind sign-in.
 */
export default async function LoyaltyPosterPage() {
  const {
    data: { user },
  } = await createClient().auth.getUser();
  if (!user) redirect('/admin/login');

  const joinUrl = `${requestOrigin()}${joinPath()}`;
  const qr = await qrSvg(joinUrl, { dark: '#4A1E42', light: '#FFFFFF', margin: 0 });

  return (
    <main className="min-h-screen bg-sand/50 py-8 print:bg-white print:py-0">
      <style>{`@page { size: A4; margin: 0; } @media print { .no-print { display: none !important; } }`}</style>
      <div className="no-print mx-auto mb-6 flex max-w-[210mm] items-center justify-between px-4">
        <p className="text-sm text-ink-muted">Print on A4 and keep it at the counter.</p>
        <PrintButton />
      </div>

      <article className="mx-auto flex h-[297mm] w-[210mm] flex-col items-center bg-white px-[18mm] py-[20mm] text-center shadow-elevated print:shadow-none">
        <div className="flex items-center gap-3">
          <Image src="/logo.png" alt="" width={491} height={498} className="h-14 w-auto" priority />
          <p className="font-serif text-[22pt] font-medium tracking-[-0.01em] text-ink">
            The Pharma Generic House
          </p>
        </div>

        <p className="mt-[14mm] text-[13pt] font-semibold uppercase tracking-[0.16em] text-teal-deep">
          Free loyalty card
        </p>
        <h1 className="mt-3 font-serif text-[40pt] font-medium leading-[1.05] tracking-[-0.02em] text-plum-deep">
          {STREAK_MONTHS} months in a row.
          <br />
          Next 2 months {LOYALTY_DISCOUNT_PERCENT}% off.
        </h1>

        <div
          className="mt-[12mm] aspect-square w-[78mm] [&_svg]:h-full [&_svg]:w-full"
          dangerouslySetInnerHTML={{ __html: qr }}
        />
        <p className="mt-5 font-serif text-[20pt] font-medium text-ink">Scan to get your card</p>
        <p className="mt-1 text-[12pt] text-ink-muted">Opens on any phone. No app needed.</p>

        <div className="mt-auto grid w-full grid-cols-2 gap-6 border-t border-line pt-[8mm] text-left">
          <div>
            <p className="font-serif text-[15pt] font-medium text-ink">Bring a friend</p>
            <p className="mt-1 text-[11.5pt] leading-snug text-ink-muted">
              They get {FRIEND_PERCENT}% off a protein powder. You get {REFERRER_PERCENT}% off one
              after their first purchase.
            </p>
          </div>
          <div>
            <p className="font-serif text-[15pt] font-medium text-ink">One visit a month</p>
            <p className="mt-1 text-[11.5pt] leading-snug text-ink-muted">
              Show your card when you buy your monthly medicines. Missing a month starts the count
              again.
            </p>
          </div>
        </div>
      </article>
    </main>
  );
}
