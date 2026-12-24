'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SHOP_PHONE_TEL } from '@/lib/constants';

export function CardFinder({
  telugu,
  strings,
}: {
  telugu: boolean;
  strings: { title: string; body: string; call: string; newHere: string };
}) {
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
    <main className={`loyalty-page grid min-h-[100dvh] place-items-center bg-bg px-6 text-center${telugu ? ' lang-te' : ''}`}>
      <div className="max-w-sm">
        <h1 className="font-serif text-[1.75rem] font-medium tracking-[-0.02em] text-ink">
          {strings.title}
        </h1>
        <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink-muted">
          {strings.body}
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <a
            href={`tel:${SHOP_PHONE_TEL}`}
            className="inline-flex min-h-12 items-center justify-center rounded-xl bg-plum px-4 py-2.5 font-medium text-bg"
          >
            {strings.call}
          </a>
          <Link href="/join" className="text-[0.9375rem] font-medium text-plum">
            {strings.newHere}
          </Link>
        </div>
      </div>
    </main>
  );
}
