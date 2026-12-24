import type { Metadata, Viewport } from 'next';
import Image from 'next/image';
import { createAdminClient } from '@/lib/supabase/admin';
import { findByReferralCode } from '@/lib/loyalty-server';
import {
  FRIEND_PERCENT,
  LOYALTY_DISCOUNT_PERCENT,
  STREAK_MONTHS,
  firstName,
} from '@/lib/loyalty';
import { cardStrings, fill } from '@/lib/loyalty-i18n';
import { getLocale } from '@/lib/i18n';
import { CardLanguageToggle } from '@/components/loyalty/card-language-toggle';
import { JoinForm } from './join-form';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: { absolute: 'Get your card · The Pharma Generic House' },
  description: 'Free loyalty card for The Pharma Generic House, Vijayawada.',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: '#FAF6F0' };

export default async function JoinPage({
  searchParams,
}: {
  searchParams: { ref?: string };
}) {
  const ref = typeof searchParams.ref === 'string' ? searchParams.ref : '';
  const referrer = ref ? await findByReferralCode(createAdminClient(), ref) : null;

  const locale = getLocale();
  const s = cardStrings(locale);
  const numbers = { pct: LOYALTY_DISCOUNT_PERCENT, total: STREAK_MONTHS };

  return (
    <main className={`loyalty-page min-h-[100dvh] bg-bg pb-10${locale === 'te' ? ' lang-te' : ''}`}>
      <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-5 pt-[max(1.75rem,env(safe-area-inset-top))]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Image src="/logo.png" alt="" width={491} height={498} className="h-10 w-auto" priority />
            <p
              className="font-serif text-[1.0625rem] font-medium leading-tight tracking-[-0.01em] text-ink"
              lang="en"
              style={{ fontFamily: 'var(--font-fraunces), var(--font-noto-serif-telugu), serif' }}
            >
              The Pharma Generic House
            </p>
          </div>
          <CardLanguageToggle locale={locale} label={s.switchTo} ariaLabel={s.switchAria} />
        </div>

        <div>
          {referrer ? (
            <p className="eyebrow eyebrow--teal">
              {fill(s.joinInvited, { name: firstName(referrer.name) })}
            </p>
          ) : (
            <p className="eyebrow">{s.joinEyebrow}</p>
          )}
          <h1 className="mt-2 font-serif text-[2rem] font-medium leading-[1.1] tracking-[-0.02em] text-ink">
            {referrer ? fill(s.joinTitleInvited, { pct: FRIEND_PERCENT }) : s.joinTitle}
          </h1>
          <ul className="mt-4 space-y-2 text-[0.9375rem] leading-relaxed text-ink-muted">
            {referrer && <li>• {fill(s.joinBulletWelcome, { pct: FRIEND_PERCENT })}</li>}
            <li>• {fill(s.joinBulletStreak, numbers)}</li>
            <li>• {s.joinBulletFriends}</li>
          </ul>
        </div>

        <JoinForm
          refCode={referrer ? referrer.referral_code : null}
          badRef={!!ref && !referrer}
          strings={{
            name: s.formName,
            namePlaceholder: s.formNamePlaceholder,
            mobile: s.formMobile,
            submit: s.formSubmit,
            finePrint: s.formFinePrint,
            badRefLink: s.errBadRefLink,
            errors: {
              invalidName: s.errInvalidName,
              invalidPhone: s.errInvalidPhone,
              exists: s.errExists,
              badReferrer: s.errBadReferrer,
              failed: s.errFailed,
            },
          }}
        />
      </div>
    </main>
  );
}
