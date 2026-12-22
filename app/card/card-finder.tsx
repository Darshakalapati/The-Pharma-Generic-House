'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SHOP_PHONE, SHOP_PHONE_TEL } from '@/lib/constants';

export function CardFinder() {
  const router = useRouter();
  const [missing, setMissing] = React.useState(false);

  React.useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem('pgh-card-path');
    } catch {
      /* ignore */
    }
    if (saved && /^\/card\/[A-Za-z0-9_-]{16,64}$/.test(saved)) router.replace(saved);
    else setMissing(true);
  }, [router]);

  if (!missing) return <main className="min-h-[100dvh] bg-bg" />;

  return (
    <main className="grid min-h-[100dvh] place-items-center bg-bg px-6 text-center">
      <div className="max-w-sm">
        <h1 className="font-serif text-[1.75rem] font-medium tracking-[-0.02em] text-ink">
          Your card isn&apos;t saved on this phone
        </h1>
        <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink-muted">
          Open the card link we sent you on WhatsApp, or ask us at the counter to send it again.
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <a
            href={`tel:${SHOP_PHONE_TEL}`}
            className="inline-flex h-12 items-center justify-center rounded-xl bg-plum font-medium text-bg"
          >
            Call {SHOP_PHONE}
          </a>
          <Link href="/join" className="text-[0.9375rem] font-medium text-plum">
            New here? Get a card
          </Link>
        </div>
      </div>
    </main>
  );
}
