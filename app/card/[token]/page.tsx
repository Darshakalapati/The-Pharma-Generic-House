import type { Metadata, Viewport } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Gift, MessageCircle, Phone, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { loadCard } from '@/lib/loyalty-server';
import {
  FRIEND_PERCENT,
  LOYALTY_DISCOUNT_PERCENT,
  REFERRER_PERCENT,
  STREAK_MONTHS,
  cardPath,
  cardStatus,
  firstName,
  formatMonth,
  inviteWhatsAppText,
  joinPath,
  shopMonth,
} from '@/lib/loyalty';
import { qrSvg } from '@/lib/qr';
import { requestOrigin } from '@/lib/request-origin';
import { SHOP_ADDRESS_LINES, SHOP_PHONE, SHOP_PHONE_TEL } from '@/lib/constants';
import { StreakMeter } from '@/components/loyalty/streak-meter';
import { AddToHome } from '@/components/loyalty/add-to-home';

export const dynamic = 'force-dynamic';

type Params = { params: { token: string } };

export function generateMetadata({ params }: Params): Metadata {
  return {
    title: { absolute: 'My card · The Pharma Generic House' },
    robots: { index: false, follow: false },
    manifest: `/card/${params.token}/manifest.webmanifest`,
    appleWebApp: { capable: true, title: 'PGH Card', statusBarStyle: 'default' },
  };
}

export const viewport: Viewport = {
  themeColor: '#FAF6F0',
  width: 'device-width',
  initialScale: 1,
};

export default async function CardPage({ params }: Params) {
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(params.token)) notFound();

  const card = await loadCard(createAdminClient(), { token: params.token });
  if (!card) notFound();

  const { customer, visits, rewards, friends, referrerName } = card;
  const status = cardStatus(visits);
  const origin = requestOrigin();
  const cardUrl = `${origin}${cardPath(customer.card_token)}`;
  const joinUrl = `${origin}${joinPath(customer.referral_code)}`;
  const qr = await qrSvg(cardUrl, { dark: '#1F1A1F', light: '#FFFFFF', margin: 0 });

  // Staff who open a card on the shop phone get a shortcut into the panel.
  const {
    data: { user },
  } = await createClient().auth.getUser();

  const available = rewards.filter((r) => r.status === 'available');
  const waitingFriends = friends.filter((f) => !f.purchased);
  const member = formatMonth(shopMonth(new Date(customer.created_at)));

  return (
    <main className="min-h-[100dvh] bg-bg pb-[max(2rem,env(safe-area-inset-bottom))]">
      {user && (
        <Link
          href={`/admin/loyalty/${customer.id}`}
          className="flex items-center justify-center gap-2 bg-teal-deep px-4 py-3 text-[0.875rem] font-medium text-white"
        >
          <ShieldCheck className="h-4 w-4" /> Staff: open this card in the panel
        </Link>
      )}

      <div className="mx-auto flex w-full max-w-md flex-col gap-5 px-4 pt-[max(1.25rem,env(safe-area-inset-top))]">
        {/* The card itself */}
        <section
          className="relative overflow-hidden rounded-[1.5rem] bg-plum-deep p-6 text-bg shadow-elevated"
          aria-label="Loyalty card"
        >
          <div
            aria-hidden
            className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full border border-white/10"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -right-4 -top-8 h-32 w-32 rounded-full border border-white/10"
          />
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-bg">
              <Image src="/logo.png" alt="" width={491} height={498} className="h-8 w-auto" priority />
            </span>
            <div className="leading-tight">
              <p className="font-serif text-[1rem] font-medium tracking-[-0.01em]">
                The Pharma Generic House
              </p>
              <p className="text-[0.6875rem] font-medium uppercase tracking-[0.14em] text-bg/70">
                Loyalty card
              </p>
            </div>
          </div>

          <p className="mt-8 font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em]">
            {customer.name}
          </p>
          <div className="mt-4 flex items-end justify-between gap-4 text-[0.8125rem]">
            <div>
              <p className="text-bg/60">Member since</p>
              <p className="font-medium">{member}</p>
            </div>
            <div className="text-right">
              <p className="text-bg/60">Friend code</p>
              <p className="font-medium tracking-[0.06em]">{customer.referral_code}</p>
            </div>
          </div>
        </section>

        {/* QR for the counter */}
        <section className="flex flex-col items-center rounded-2xl border border-line bg-white p-6 shadow-soft">
          <div
            className="aspect-square w-full max-w-[13rem] [&_svg]:h-full [&_svg]:w-full"
            role="img"
            aria-label="Your card QR code"
            dangerouslySetInnerHTML={{ __html: qr }}
          />
          <p className="mt-4 text-center text-[0.9375rem] font-medium text-ink">
            Show this at the counter every month
          </p>
        </section>

        {/* This month */}
        <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
          <p className="eyebrow">Monthly visits</p>
          <StatusLine status={status} />
          <StreakMeter
            className="mt-5"
            completed={status.state === 'done' ? status.thisMonthPosition : status.completed}
            current={status.thisMonthPosition}
          />
          <p className="mt-5 text-[0.8125rem] leading-relaxed text-ink-muted">
            Buy your monthly medicines here for {STREAK_MONTHS} months in a row, and your next 2
            months are {LOYALTY_DISCOUNT_PERCENT}% off the whole bill. One visit counts per month.
            Missing a month starts the count again.
          </p>
        </section>

        {/* Rewards */}
        {(available.length > 0 || waitingFriends.length > 0) && (
          <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
            <p className="eyebrow">Your rewards</p>
            <ul className="mt-3 space-y-3">
              {available.map((r) => (
                <li key={r.id} className="flex items-start gap-3 rounded-xl bg-teal-tint p-4">
                  <Gift className="mt-0.5 h-5 w-5 shrink-0 text-teal-deep" />
                  <div>
                    <p className="font-medium text-ink">
                      {r.percent}% off one {r.item.toLowerCase()}
                    </p>
                    <p className="mt-0.5 text-[0.8125rem] text-ink-muted">
                      {r.kind === 'friend_welcome'
                        ? `Welcome gift${referrerName ? ` — invited by ${referrerName}` : ''}. Ready at the counter.`
                        : 'For inviting a friend. Ready at the counter.'}
                    </p>
                  </div>
                </li>
              ))}
              {waitingFriends.map((f) => (
                <li key={f.id} className="flex items-start gap-3 rounded-xl bg-sand/60 p-4">
                  <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-plum-soft" />
                  <div>
                    <p className="font-medium text-ink">{firstName(f.name)} joined with your code</p>
                    <p className="mt-0.5 text-[0.8125rem] text-ink-muted">
                      Your {REFERRER_PERCENT}% off a protein powder unlocks after their first
                      purchase.
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Invite */}
        <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-plum" />
            <p className="eyebrow">Invite a friend</p>
          </div>
          <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink">
            Your friend gets <strong>{FRIEND_PERCENT}% off</strong> a protein powder. After their
            first purchase, you get <strong>{REFERRER_PERCENT}% off</strong> one too.
          </p>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(inviteWhatsAppText(joinUrl))}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1F7A4D] text-[0.9375rem] font-medium text-white active:opacity-90"
          >
            <MessageCircle className="h-4 w-4" /> Share on WhatsApp
          </a>
          {friends.length > 0 && (
            <p className="mt-3 text-center text-[0.8125rem] text-ink-muted">
              {friends.length} {friends.length === 1 ? 'friend has' : 'friends have'} joined with
              your code
            </p>
          )}
        </section>

        <AddToHome cardPath={cardPath(customer.card_token)} />

        <footer className="px-1 pt-2 text-center text-[0.8125rem] leading-relaxed text-ink-muted">
          <a href={`tel:${SHOP_PHONE_TEL}`} className="inline-flex items-center gap-1.5 font-medium text-plum">
            <Phone className="h-3.5 w-3.5" /> {SHOP_PHONE}
          </a>
          <p className="mt-1">{SHOP_ADDRESS_LINES.slice(1).join(', ')}</p>
        </footer>
      </div>
    </main>
  );
}

function StatusLine({ status }: { status: ReturnType<typeof cardStatus> }) {
  let title: string;
  let detail: string;

  if (status.thisMonthDiscount > 0) {
    title =
      status.state === 'done'
        ? `${LOYALTY_DISCOUNT_PERCENT}% off this month`
        : `Your ${LOYALTY_DISCOUNT_PERCENT}% month is here`;
    detail =
      status.state === 'done'
        ? `Month ${status.thisMonthPosition} — every bill this month is ${LOYALTY_DISCOUNT_PERCENT}% off.`
        : `Visit this month and your whole bill is ${LOYALTY_DISCOUNT_PERCENT}% off.`;
  } else if (status.state === 'done') {
    title = `Month ${status.thisMonthPosition} of ${STREAK_MONTHS} done`;
    const left = STREAK_MONTHS - status.thisMonthPosition;
    detail =
      left === 0
        ? `Come back next month for ${LOYALTY_DISCOUNT_PERCENT}% off.`
        : `${left} more ${left === 1 ? 'month' : 'months'} to your ${LOYALTY_DISCOUNT_PERCENT}% months.`;
  } else if (status.state === 'due') {
    title = `Month ${status.thisMonthPosition} is waiting`;
    detail = 'Visit this month to keep your streak going.';
  } else {
    title = status.streakBroken ? 'Start a new streak' : 'Start your 12 months';
    detail = status.streakBroken
      ? 'A month was missed, so the count starts again with your next visit.'
      : 'Your first visit counts as month 1.';
  }

  return (
    <div className="mt-2">
      <p className="font-serif text-[1.375rem] font-medium leading-tight tracking-[-0.015em] text-ink">
        {title}
      </p>
      <p className="mt-1 text-[0.9375rem] text-ink-muted">{detail}</p>
    </div>
  );
}
