import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { qrSvg } from '@/lib/qr';
import { requestOrigin } from '@/lib/request-origin';
import { joinPath } from '@/lib/loyalty';
import { PosterSheet } from '@/components/loyalty/poster-sheet';
import { PrintButton } from './print-button';

export const metadata: Metadata = { title: 'Counter QR poster' };
export const dynamic = 'force-dynamic';

/**
 * A4 poster for the counter: scan → /join. Sits outside the dashboard layout
 * so it prints with no sidebar; middleware still keeps it behind sign-in. The
 * sheet itself is components/loyalty/poster-sheet.tsx.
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
        <p className="text-sm text-ink-muted">Print on A4, in colour if you can, and keep it at the counter.</p>
        <PrintButton />
      </div>

      <PosterSheet qr={qr} />
    </main>
  );
}
