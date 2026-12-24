import type { Metadata, Viewport } from 'next';
import type { CSSProperties } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CalendarDays, FlaskConical, Gift, MapPin, MessageCircle, Phone, ShieldCheck, Sparkles, Stethoscope, Tag, Users } from 'lucide-react';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { activeOffers, loadCard } from '@/lib/loyalty-server';
import {
  FRIEND_PERCENT,
  GOLD_FROM,
  LOYALTY_DISCOUNT_PERCENT,
  REFERRER_PERCENT,
  REWARD_ITEM,
  SILVER_FROM,
  STREAK_MONTHS,
  cardLevel,
  cardPath,
  cardStatus,
  firstName,
  formatMonth,
  joinPath,
  monthsCounted,
  nextMedicineDay,
  shopMonth,
  type CardLevel,
  type MedicineDay,
} from '@/lib/loyalty';
import { cardStrings, fill, type CardStrings } from '@/lib/loyalty-i18n';
import { getDictionary, getLocale } from '@/lib/i18n';
import { getSchedule, getShopSettings } from '@/lib/settings';
import { qrSvg } from '@/lib/qr';
import { requestOrigin } from '@/lib/request-origin';
import { SHOP_ADDRESS_LINES, SHOP_PHONE, SHOP_PHONE_TEL, SHOP_WHATSAPP, getMapsUrl } from '@/lib/constants';
import { telLink, whatsappLink } from '@/lib/utils';
import { StreakMeter } from '@/components/loyalty/streak-meter';
import { AddToHome } from '@/components/loyalty/add-to-home';
import { CardReminders } from '@/components/loyalty/card-reminders';
import { CardLanguageToggle } from '@/components/loyalty/card-language-toggle';
import { CardShopStatus } from '@/components/loyalty/card-shop-status';
import { CardMedicineSearch } from '@/components/loyalty/card-medicine-search';
import { FamilyCards } from '@/components/loyalty/family-cards';
import { CardOrder } from '@/components/loyalty/card-order';
import { CardShortcut } from '@/components/loyalty/card-shortcut';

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

/**
 * How the card looks at each level. Same layout throughout — only the
 * surface and the ink on it change, so the card a customer knows simply
 * turns silver, then gold.
 */
const LEVEL_LOOK: Record<
  CardLevel,
  { surface?: CSSProperties; card: string; muted: string; faint: string; ring: string; logo: string; chip: string }
> = {
  plum: {
    card: 'bg-plum-deep text-bg',
    muted: 'text-bg/70',
    faint: 'text-bg/60',
    ring: 'border-white/10',
    logo: 'bg-bg',
    chip: 'border-white/25 text-bg/85',
  },
  silver: {
    surface: {
      background:
        'linear-gradient(135deg, #F7F7F9 0%, #D9DAE1 38%, #F1F1F4 62%, #C6C8D1 100%)',
    },
    card: 'text-ink',
    muted: 'text-ink/70',
    faint: 'text-ink/55',
    ring: 'border-black/[0.07]',
    logo: 'bg-white',
    chip: 'border-black/20 text-ink/80',
  },
  gold: {
    surface: {
      background:
        'linear-gradient(135deg, #F8ECC4 0%, #DFB95F 38%, #F3E2A8 62%, #C99B3B 100%)',
    },
    card: 'text-[#2A0F25]',
    muted: 'text-[#2A0F25]/75',
    faint: 'text-[#2A0F25]/60',
    ring: 'border-[#2A0F25]/10',
    logo: 'bg-white/90',
    chip: 'border-[#2A0F25]/30 text-[#2A0F25]/85',
  },
};

/** Bold the "60% off" / "60% తగ్గింపు" runs inside a sentence. */
function Emphasised({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\d+%(?: off| తగ్గింపు)?)/).map((part, i) =>
        /^\d+%/.test(part) ? <strong key={i}>{part}</strong> : <span key={i}>{part}</span>
      )}
    </>
  );
}

export default async function CardPage({ params }: Params) {
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(params.token)) notFound();

  const db = createAdminClient();
  const [card, offers, settings, schedule] = await Promise.all([
    loadCard(db, { token: params.token }),
    activeOffers(db),
    getShopSettings(),
    getSchedule(),
  ]);
  if (!card) notFound();

  const locale = getLocale();
  const s = cardStrings(locale);
  const dict = getDictionary(locale);
  // Shop details as edited in Admin › Settings, with the built-in ones behind them.
  const shopWhatsApp = settings.shop_whatsapp.replace(/\D/g, '') || SHOP_WHATSAPP;
  const shopPhone = settings.shop_phone.trim() || SHOP_PHONE;

  const { customer, visits, rewards, friends, referrerName } = card;
  const status = cardStatus(visits);
  const level = cardLevel(status);
  const look = LEVEL_LOOK[level];
  const counted = monthsCounted(status);
  const origin = requestOrigin();
  const cardUrl = `${origin}${cardPath(customer.card_token)}`;
  const joinUrl = `${origin}${joinPath(customer.referral_code)}`;
  const qr = await qrSvg(cardUrl, { dark: '#1F1A1F', light: '#FFFFFF', margin: 0 });

  // Staff who open a card on the shop phone get a shortcut into the panel.
  const {
    data: { user },
  } = await createClient().auth.getUser();

  const medicineDay = nextMedicineDay(visits[0]);

  const available = rewards.filter((r) => r.status === 'available');
  const waitingFriends = friends.filter((f) => !f.purchased);
  const member = formatMonth(shopMonth(new Date(customer.created_at)), locale);
  const levelName = level === 'gold' ? s.levelGold : level === 'silver' ? s.levelSilver : s.levelPlum;
  const nextLevelNote =
    counted < SILVER_FROM
      ? fill(s.silverFrom, { n: SILVER_FROM })
      : counted < GOLD_FROM
        ? fill(s.goldFrom, { n: GOLD_FROM })
        : null;
  const itemName = (item: string) =>
    item === REWARD_ITEM ? s.proteinPowder : locale === 'en' ? item.toLowerCase() : item;

  return (
    <main
      className={`loyalty-page min-h-[100dvh] bg-bg pb-[max(2rem,env(safe-area-inset-bottom))]${
        locale === 'te' ? ' lang-te' : ''
      }`}
    >
      {user && (
        <Link
          href={`/admin/loyalty/${customer.id}`}
          className="flex items-center justify-center gap-2 bg-teal-deep px-4 py-3 text-[0.875rem] font-medium text-white"
        >
          <ShieldCheck className="h-4 w-4" /> Staff: open this card in the panel
        </Link>
      )}

      <CardShortcut />

      <div className="mx-auto flex w-full max-w-md flex-col gap-5 px-4 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <div className="flex justify-end">
          <CardLanguageToggle locale={locale} label={s.switchTo} ariaLabel={s.switchAria} />
        </div>

        {/* The card itself */}
        <section
          className={`relative overflow-hidden rounded-[1.5rem] p-6 shadow-elevated ${look.card}`}
          style={look.surface}
          aria-label={`${s.loyaltyCard} — ${levelName}`}
        >
          <div
            aria-hidden
            className={`pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full border ${look.ring}`}
          />
          <div
            aria-hidden
            className={`pointer-events-none absolute -right-4 -top-8 h-32 w-32 rounded-full border ${look.ring}`}
          />
          <div className="flex items-center gap-3">
            <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${look.logo}`}>
              <Image src="/logo.png" alt="" width={491} height={498} className="h-8 w-auto" priority />
            </span>
            <div className="leading-tight">
              <p className="font-serif text-[1rem] font-medium tracking-[-0.01em]" lang="en" style={{ fontFamily: 'var(--font-fraunces), var(--font-noto-serif-telugu), serif' }}>
                The Pharma Generic House
              </p>
              <p className={`mt-0.5 text-[0.6875rem] font-medium uppercase tracking-[0.14em] ${look.muted}`}>
                {s.loyaltyCard}
              </p>
            </div>
          </div>

          {/* Latin names stay in the brand serif; a name typed in Telugu falls through to the Telugu serif. */}
          <p
            className="mt-8 font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em]"
            style={{ fontFamily: 'var(--font-fraunces), var(--font-noto-serif-telugu), serif' }}
          >
            {customer.name}
          </p>
          <p
            className={`mt-3 inline-flex rounded-full border px-3 py-1 text-[0.6875rem] font-semibold uppercase leading-[1.4] tracking-[0.14em] ${look.chip}`}
          >
            {levelName}
          </p>
          <div className="mt-4 flex items-end justify-between gap-4 text-[0.8125rem]">
            <div>
              <p className={look.faint}>{s.memberSince}</p>
              <p className="font-medium">{member}</p>
            </div>
            <div className="text-right">
              <p className={look.faint}>{s.friendCode}</p>
              <p className="font-medium tracking-[0.06em]">{customer.referral_code}</p>
            </div>
          </div>
        </section>

        {/* QR for the counter */}
        <section className="flex flex-col items-center rounded-2xl border border-line bg-white p-6 shadow-soft">
          <div
            className="aspect-square w-full max-w-[13rem] [&_svg]:h-full [&_svg]:w-full"
            role="img"
            aria-label={s.qrAria}
            dangerouslySetInnerHTML={{ __html: qr }}
          />
          <p className="mt-4 text-center text-[0.9375rem] font-medium text-ink">{s.showAtCounter}</p>
        </section>

        {/* This month */}
        <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
          <p className="eyebrow">{s.monthlyVisits}</p>
          <StatusLine status={status} s={s} />
          <StreakMeter
            className="mt-5"
            completed={counted}
            current={status.thisMonthPosition}
            offLabel={fill(s.pctOff, { pct: LOYALTY_DISCOUNT_PERCENT })}
          />
          {medicineDay && <MedicineDayLine day={medicineDay} s={s} locale={locale} />}
          {nextLevelNote && (
            <p className="mt-4 text-[0.8125rem] font-medium text-plum">{nextLevelNote}</p>
          )}
          <p className="mt-3 text-[0.8125rem] leading-relaxed text-ink-muted">
            {fill(s.rules, { total: STREAK_MONTHS, pct: LOYALTY_DISCOUNT_PERCENT })}
          </p>
        </section>

        {/* The shop: open now, order, call, directions, lab test, medicine check */}
        <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <p className="eyebrow">{s.shopTitle}</p>
            <CardShopStatus schedule={schedule} words={{ status: dict.status, days: dict.common.days }} />
          </div>

          <div className="mt-4">
            <CardOrder
              cardPath={cardPath(customer.card_token)}
              whatsapp={shopWhatsApp}
              strings={{
                button: s.orderButton,
                hint: s.orderHint,
                text: fill(s.orderText, { name: customer.name }),
                medsTitle: s.medsTitle,
                medsEmpty: s.medsEmpty,
                medsPrivacy: s.medsPrivacy,
                medsAddPlaceholder: s.medsAddPlaceholder,
                medsAdd: s.medsAdd,
                medsRemove: s.medsRemove,
                medsInOrder: s.medsInOrder,
              }}
            />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <a id="card-call" href={telLink(shopPhone)} className={SHOP_ACTION}>
              <Phone className="h-5 w-5 text-plum" aria-hidden />
              {s.callShop}
            </a>
            <a
              href={getMapsUrl(settings.shop_address)}
              target="_blank"
              rel="noopener noreferrer"
              className={SHOP_ACTION}
            >
              <MapPin className="h-5 w-5 text-plum" aria-hidden />
              {s.directions}
            </a>
            <a
              href={whatsappLink(shopWhatsApp, fill(s.labTestText, { name: customer.name }))}
              target="_blank"
              rel="noopener noreferrer"
              className={SHOP_ACTION}
            >
              <FlaskConical className="h-5 w-5 text-plum" aria-hidden />
              {s.labTest}
            </a>
            <Link href="/doctors" className={SHOP_ACTION}>
              <Stethoscope className="h-5 w-5 text-plum" aria-hidden />
              {s.doctor}
            </Link>
          </div>
          <p className="mt-2 text-[0.8125rem] text-ink-muted">{s.labNote}</p>

          <div className="mt-5 border-t border-line pt-5">
            <CardMedicineSearch
              cardPath={cardPath(customer.card_token)}
              whatsapp={shopWhatsApp}
              strings={{
                title: s.medSearchTitle,
                placeholder: s.medSearchPlaceholder,
                onList: s.medSearchOnList,
                add: s.medSearchAdd,
                added: s.medSearchAdded,
                ask: s.askOnWhatsApp,
                askText: fill(s.medSearchAskText, { name: customer.name }),
                none: s.medSearchNone,
                note: s.medSearchNote,
                loading: s.medSearchLoading,
                failed: s.medSearchFailed,
              }}
            />
          </div>
        </section>

        {/* Rewards */}
        {(available.length > 0 || waitingFriends.length > 0) && (
          <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
            <p className="eyebrow">{s.yourRewards}</p>
            <ul className="mt-3 space-y-3">
              {available.map((r) => (
                <li key={r.id} className="flex items-start gap-3 rounded-xl bg-teal-tint p-4">
                  <Gift className="mt-0.5 h-5 w-5 shrink-0 text-teal-deep" />
                  <div>
                    <p className="font-medium text-ink">
                      {fill(s.rewardLine, { pct: r.percent, item: itemName(r.item) })}
                    </p>
                    <p className="mt-0.5 text-[0.8125rem] text-ink-muted">
                      {r.kind === 'friend_welcome'
                        ? referrerName
                          ? fill(s.welcomeGiftFrom, { name: referrerName })
                          : s.welcomeGift
                        : s.forInviting}
                    </p>
                  </div>
                </li>
              ))}
              {waitingFriends.map((f) => (
                <li key={f.id} className="flex items-start gap-3 rounded-xl bg-sand/60 p-4">
                  <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-plum-soft" />
                  <div>
                    <p className="font-medium text-ink">
                      {fill(s.friendJoined, { name: firstName(f.name) })}
                    </p>
                    <p className="mt-0.5 text-[0.8125rem] text-ink-muted">
                      {fill(s.friendPending, { pct: REFERRER_PERCENT })}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Offers from the shop — edited in Admin › Loyalty cards › Offers */}
        {offers.length > 0 && (
          <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
            <div className="flex items-center gap-2">
              <Tag className="h-4 w-4 text-plum" aria-hidden />
              <p className="eyebrow">{s.offersTitle}</p>
            </div>
            <ul className="mt-3 space-y-3">
              {offers.map((o) => {
                const title = (locale === 'te' && o.title_te?.trim()) || o.title_en;
                const text = (locale === 'te' && o.body_te?.trim()) || o.body_en?.trim() || '';
                const until = o.ends_on
                  ? new Intl.DateTimeFormat(locale === 'te' ? 'te-IN' : 'en-IN', {
                      day: 'numeric',
                      month: 'long',
                      timeZone: 'UTC',
                    }).format(new Date(`${o.ends_on}T00:00:00Z`))
                  : null;
                return (
                  <li key={o.id} className="rounded-xl bg-plum-tint p-4">
                    <p className="font-serif text-[1.125rem] font-medium leading-snug tracking-[-0.01em] text-ink">
                      {title}
                    </p>
                    {text && (
                      <p className="mt-1 whitespace-pre-line text-[0.9375rem] leading-relaxed text-ink-muted">
                        {text}
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                      <a
                        href={whatsappLink(SHOP_WHATSAPP, fill(s.offerWhatsAppText, { title }))}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[0.9375rem] font-medium text-plum"
                      >
                        <MessageCircle className="h-4 w-4" /> {s.askOnWhatsApp}
                      </a>
                      {until && (
                        <span className="text-[0.8125rem] text-ink-muted">
                          {fill(s.offerUntil, { date: until })}
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* Invite */}
        <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-plum" />
            <p className="eyebrow">{s.inviteTitle}</p>
          </div>
          <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink">
            <Emphasised text={fill(s.inviteBody, { friend: FRIEND_PERCENT, you: REFERRER_PERCENT })} />
          </p>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(
              fill(s.inviteText, { pct: FRIEND_PERCENT, url: joinUrl })
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1F7A4D] px-4 py-2.5 text-[0.9375rem] font-medium text-white active:opacity-90"
          >
            <MessageCircle className="h-4 w-4" /> {s.share}
          </a>
          {friends.length > 0 && (
            <p className="mt-3 text-center text-[0.8125rem] text-ink-muted">
              {friends.length === 1 ? s.friendsJoinedOne : fill(s.friendsJoinedMany, { n: friends.length })}
            </p>
          )}
        </section>

        <CardReminders
          token={customer.card_token}
          locale={locale}
          strings={{
            title: s.remindTitle,
            body: s.remindBody,
            turnOn: s.remindOn,
            isOn: s.remindIsOn,
            isOnBody: s.remindIsOnBody,
            turnOff: s.remindOff,
            iosHint: s.remindIosHint,
            blocked: s.remindBlocked,
            failed: s.remindFailed,
          }}
        />

        <FamilyCards
          cardPath={cardPath(customer.card_token)}
          name={customer.name}
          strings={{
            title: s.familyTitle,
            body: s.familyBody,
            open: s.familyOpen,
            remove: s.familyRemove,
            how: s.familyHow,
            newCard: s.familyNew,
          }}
        />

        <AddToHome
          cardPath={cardPath(customer.card_token)}
          strings={{
            title: s.homeTitle,
            installBody: s.homeInstallBody,
            installButton: s.homeInstallButton,
            iosStep1: s.homeIosStep1,
            iosStep2: s.homeIosStep2,
            androidStep1: s.homeAndroidStep1,
            androidStep2: s.homeAndroidStep2,
            hide: s.homeHide,
          }}
        />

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

const SHOP_ACTION =
  'flex min-h-[3.25rem] scroll-mt-24 items-center justify-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5 text-center text-[0.9375rem] font-medium leading-tight text-ink active:bg-sand';

/** "Next medicine day · 8 January · 6 days left", under the month's status. */
function MedicineDayLine({ day, s, locale }: { day: MedicineDay; s: CardStrings; locale: 'en' | 'te' }) {
  const date = new Intl.DateTimeFormat(locale === 'te' ? 'te-IN' : 'en-IN', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${day.date}T00:00:00Z`));

  return (
    <div className="mt-4 flex items-start gap-3 rounded-xl bg-teal-tint px-4 py-3">
      <CalendarDays className="mt-0.5 h-5 w-5 shrink-0 text-teal-deep" aria-hidden />
      {day.daysLeft < 0 ? (
        <p className="text-[0.9375rem] leading-relaxed text-ink">{fill(s.medDayPassed, { date })}</p>
      ) : day.daysLeft === 0 ? (
        <p className="text-[0.9375rem] font-medium text-ink">{s.medDayToday}</p>
      ) : (
        <div>
          <p className="text-[0.8125rem] text-ink-muted">{s.medDayLabel}</p>
          <p className="font-medium text-ink">
            {date}
            <span className="font-normal text-ink-muted">
              {' · '}
              {day.daysLeft === 1 ? s.medDayTomorrow : fill(s.medDayDaysLeft, { n: day.daysLeft })}
            </span>
          </p>
        </div>
      )}
    </div>
  );
}

function StatusLine({ status, s }: { status: ReturnType<typeof cardStatus>; s: CardStrings }) {
  const pct = LOYALTY_DISCOUNT_PERCENT;
  const n = status.thisMonthPosition;
  let title: string;
  let detail: string;

  if (status.thisMonthDiscount > 0) {
    title = fill(status.state === 'done' ? s.discountDoneTitle : s.discountDueTitle, { pct });
    detail = fill(status.state === 'done' ? s.discountDoneDetail : s.discountDueDetail, { pct, n });
  } else if (status.state === 'done') {
    title = fill(s.doneTitle, { n, total: STREAK_MONTHS });
    const left = STREAK_MONTHS - n;
    detail =
      left === 0
        ? fill(s.doneNextDiscount, { pct })
        : left === 1
          ? fill(s.doneMoreOne, { pct })
          : fill(s.doneMoreMany, { pct, left });
  } else if (status.state === 'due') {
    title = fill(s.dueTitle, { n });
    detail = s.dueDetail;
  } else {
    title = status.streakBroken ? s.startAgainTitle : fill(s.startTitle, { total: STREAK_MONTHS });
    detail = status.streakBroken ? s.brokenDetail : s.startDetail;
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
