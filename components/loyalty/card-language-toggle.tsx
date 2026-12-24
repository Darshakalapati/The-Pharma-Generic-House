'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Languages } from 'lucide-react';

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/**
 * Telugu / English switch for the card and join pages.
 *
 * Writes the same `lang` cookie the website's toggle uses, then refreshes so
 * the server renders the page in the other language. The label is always the
 * language you would switch TO, written in that language.
 */
export function CardLanguageToggle({
  locale,
  label,
  ariaLabel,
}: {
  locale: 'en' | 'te';
  label: string;
  ariaLabel: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();

  const switchLanguage = () => {
    const next = locale === 'en' ? 'te' : 'en';
    document.cookie = `lang=${next};path=/;max-age=${ONE_YEAR_SECONDS};samesite=lax`;
    startTransition(() => router.refresh());
  };

  return (
    <button
      type="button"
      onClick={switchLanguage}
      disabled={pending}
      aria-label={ariaLabel}
      lang={locale === 'en' ? 'te' : 'en'}
      className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-white px-4 text-[0.9375rem] font-medium text-ink shadow-soft transition-colors active:bg-sand disabled:opacity-60"
    >
      <Languages className="h-4 w-4 text-plum" aria-hidden />
      {label}
    </button>
  );
}
