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
  icon = true,
}: {
  locale: 'en' | 'te';
  label: string;
  ariaLabel: string;
  /** The small "languages" mark before the label. The card leaves it out. */
  icon?: boolean;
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
      className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full border border-plum-deep/30 px-3.5 text-[0.9375rem] font-medium text-plum-deep transition-colors active:bg-plum-deep/10 disabled:opacity-60"
    >
      {icon && <Languages className="h-4 w-4 text-plum" aria-hidden />}
      {label}
    </button>
  );
}
