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

  return (
    <main className="min-h-[100dvh] bg-bg pb-10">
      <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-5 pt-[max(1.75rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-3">
          <Image src="/logo.png" alt="" width={491} height={498} className="h-10 w-auto" priority />
          <p className="font-serif text-[1.0625rem] font-medium tracking-[-0.01em] text-ink">
            The Pharma Generic House
          </p>
        </div>

        <div>
          {referrer ? (
            <p className="eyebrow eyebrow--teal">
              {firstName(referrer.name)} invited you
            </p>
          ) : (
            <p className="eyebrow">Free loyalty card</p>
          )}
          <h1 className="mt-2 font-serif text-[2rem] font-medium leading-[1.1] tracking-[-0.02em] text-ink">
            {referrer
              ? `${FRIEND_PERCENT}% off a protein powder, on us`
              : 'Your card, right on your phone'}
          </h1>
          <ul className="mt-4 space-y-2 text-[0.9375rem] leading-relaxed text-ink-muted">
            {referrer && (
              <li>
                • Your welcome gift: {FRIEND_PERCENT}% off one protein powder, any brand.
              </li>
            )}
            <li>
              • Buy your monthly medicines here {STREAK_MONTHS} months in a row, and the next 2
              months are {LOYALTY_DISCOUNT_PERCENT}% off.
            </li>
            <li>• Invite friends and earn protein powder rewards.</li>
          </ul>
        </div>

        <JoinForm refCode={referrer ? referrer.referral_code : null} badRef={!!ref && !referrer} />
      </div>
    </main>
  );
}
