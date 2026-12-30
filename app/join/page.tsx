import { cache } from 'react';
import type { Metadata, Viewport } from 'next';
import Image from 'next/image';
import { createAdminClient } from '@/lib/supabase/admin';
import { findByReferralCode } from '@/lib/loyalty-server';
import {
  FRIEND_PERCENT,
  LOYALTY_DISCOUNT_PERCENT,
  STREAK_MONTHS,
  firstName,
  joinPath,
} from '@/lib/loyalty';
import { cardStrings, fill } from '@/lib/loyalty-i18n';
import { getDictionary, getLocale } from '@/lib/i18n';
import { SHOP_NAME } from '@/lib/constants';
import { SHARE_IMAGE } from '@/lib/seo';
import { CardLanguageToggle } from '@/components/loyalty/card-language-toggle';
import { SamplePass } from '@/components/loyalty/sample-pass';
import { NAME_FONT } from '@/components/loyalty/styles';
import { JoinForm } from './join-form';

export const dynamic = 'force-dynamic';

export const viewport: Viewport = { themeColor: '#FAF6F0' };

/** The friend whose link this is, if any. One lookup for the page and its link preview. */
const getReferrer = cache(async (ref: string) =>
  ref ? findByReferralCode(createAdminClient(), ref) : null
);

/** The sample card shows a member three months in. */
const SAMPLE_MONTHS = 3;

/**
 * The headline: as large as lets its longer line ("Next 2 months 50% off.",
 * and its wider Telugu twin, about 12 times the type size) stay on one line
 * on this phone. 2.5rem is the page's side padding.
 */
const HEADLINE_SIZE = 'clamp(1.375rem, calc((min(100vw, 28rem) - 2.5rem) / 12), 1.875rem)';

/**
 * The two pictures in public/share state the offer in words ("12 months in a
 * row. Next 2 months 50% off." and "60% off a protein powder"). If the rules
 * change, the pictures no longer fit: the shop's general picture is used
 * until new ones are made.
 */
const PICTURES_FIT =
  Number(STREAK_MONTHS) === 12 &&
  Number(LOYALTY_DISCOUNT_PERCENT) === 50 &&
  Number(FRIEND_PERCENT) === 60;

/**
 * What WhatsApp shows under a shared sign-up link. A friend's link says who
 * invited you and what you get; the plain link says what the card gives.
 * (The tab title stays the same either way.)
 */
export async function generateMetadata({
  searchParams,
}: {
  searchParams: { ref?: string };
}): Promise<Metadata> {
  const ref = typeof searchParams.ref === 'string' ? searchParams.ref : '';
  const referrer = await getReferrer(ref);
  const offer = `${STREAK_MONTHS} months in a row, next 2 months ${LOYALTY_DISCOUNT_PERCENT}% off`;

  const title = referrer
    ? `${firstName(referrer.name)} invited you: ${FRIEND_PERCENT}% off a protein powder`
    : `Free loyalty card: ${offer}`;
  const description = referrer
    ? `Your welcome gift at ${SHOP_NAME}, Governerpeta, Vijayawada. Then ${offer}.`
    : `${SHOP_NAME}, Governerpeta, Vijayawada. Show your card each month when you buy your generic medicines. On your phone, no app to install.`;
  const picture = PICTURES_FIT
    ? {
        url: referrer ? '/share/friend-invite.png' : '/share/loyalty-card.png',
        width: 1200,
        height: 630,
        alt: title,
      }
    : SHARE_IMAGE;

  return {
    title: { absolute: 'Get your card · The Pharma Generic House' },
    description,
    robots: { index: false, follow: false },
    openGraph: {
      type: 'website',
      siteName: SHOP_NAME,
      locale: 'en_IN',
      url: referrer ? joinPath(referrer.referral_code) : joinPath(),
      title,
      description,
      images: [picture],
    },
    twitter: { card: 'summary_large_image', title, description, images: [picture.url] },
  };
}

export default async function JoinPage({
  searchParams,
}: {
  searchParams: { ref?: string };
}) {
  const ref = typeof searchParams.ref === 'string' ? searchParams.ref : '';
  const referrer = await getReferrer(ref);

  const locale = getLocale();
  const s = cardStrings(locale);
  const dict = getDictionary(locale);
  const numbers = { pct: LOYALTY_DISCOUNT_PERCENT, total: STREAK_MONTHS };

  return (
    <main
      className={`loyalty-page min-h-[100dvh] bg-bg pb-10 text-plum-deep${locale === 'te' ? ' lang-te' : ''}`}
    >
      <div className="mx-auto flex w-full max-w-md flex-col gap-5 px-5 pt-[max(1.5rem,env(safe-area-inset-top))]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Image src="/logo.png" alt="" width={491} height={498} className="h-10 w-auto" priority />
            <p
              className="font-serif text-[1.0625rem] font-medium leading-tight tracking-[-0.01em] text-plum-deep"
              lang="en"
              style={NAME_FONT}
            >
              The Pharma Generic House
            </p>
          </div>
          <CardLanguageToggle locale={locale} label={s.switchTo} ariaLabel={s.switchAria} />
        </div>

        {/* The offer first: a friend's welcome gift, or what the card gives. */}
        <div>
          <p className="eyebrow font-semibold">
            {referrer ? fill(s.joinInvited, { name: firstName(referrer.name) }) : s.joinEyebrow}
          </p>
          <h1
            className="mt-2.5 text-balance font-serif font-medium leading-[1.1] tracking-[-0.02em] text-plum-deep"
            style={{ ...NAME_FONT, fontSize: HEADLINE_SIZE }}
          >
            {referrer ? (
              fill(s.joinTitleInvited, { pct: FRIEND_PERCENT })
            ) : (
              <>
                {fill(s.joinOffer1, numbers)}
                <br />
                {fill(s.joinOffer2, numbers)}
              </>
            )}
          </h1>
          <p className="mt-3 text-[0.9375rem] leading-relaxed text-plum">
            {referrer ? fill(s.joinBulletWelcome, { pct: FRIEND_PERCENT }) : s.joinSub}
          </p>
        </div>

        {/* What they are signing up for, before the form asks for anything. */}
        <div>
          <SamplePass
            label={dict.fresh.sampleCardAria}
            name={dict.fresh.sampleName}
            level={s.levelPlum}
            months={SAMPLE_MONTHS}
            total={STREAK_MONTHS}
            lead={fill(s.moreMany, { left: STREAK_MONTHS - SAMPLE_MONTHS })}
            rest={fill(s.thenDiscount, numbers)}
          />
          <p className="mt-2 text-center text-[0.8125rem] leading-snug text-plum">{s.joinSampleNote}</p>
        </div>

        <JoinForm
          refCode={referrer ? referrer.referral_code : null}
          badRef={!!ref && !referrer}
          strings={{
            name: s.formName,
            namePlaceholder: s.formNamePlaceholder,
            mobile: s.formMobile,
            mobilePlaceholder: s.formMobilePlaceholder,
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

        <ul className="space-y-2 px-1 text-[0.875rem] leading-relaxed text-plum">
          {referrer && <li>• {fill(s.joinBulletStreak, numbers)}</li>}
          <li>• {s.joinBulletFriends}</li>
          <li>• {s.joinRule}</li>
        </ul>
      </div>
    </main>
  );
}
