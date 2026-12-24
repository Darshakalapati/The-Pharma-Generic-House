import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ChevronRight,
  FlaskConical,
  Gift,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Tag,
  Users,
} from 'lucide-react';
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
} from '@/lib/loyalty';
import { cardStrings, fill, type CardStrings } from '@/lib/loyalty-i18n';
import { getDictionary, getLocale } from '@/lib/i18n';
import { getSchedule, getShopSettings } from '@/lib/settings';
import { formatHoursSegments } from '@/lib/hours';
import { qrSvg } from '@/lib/qr';
import { requestOrigin } from '@/lib/request-origin';
import { SHOP_ADDRESS_LINES, SHOP_PHONE, SHOP_WHATSAPP, getMapsUrl } from '@/lib/constants';
import { telLink, whatsappLink } from '@/lib/utils';
import { StreakMeter } from '@/components/loyalty/streak-meter';
import { AddToHome } from '@/components/loyalty/add-to-home';
import { CardReminders } from '@/components/loyalty/card-reminders';
import { CardLanguageToggle } from '@/components/loyalty/card-language-toggle';
import { CardShopStatus } from '@/components/loyalty/card-shop-status';
import { CardMedicineSearch } from '@/components/loyalty/card-medicine-search';
import { FamilyCards } from '@/components/loyalty/family-cards';
import { CardMedicines, CardOrderButton } from '@/components/loyalty/card-order';
import { CardShortcut } from '@/components/loyalty/card-shortcut';
import { CardTabs } from '@/components/loyalty/card-tabs';
import { CardQr } from '@/components/loyalty/card-qr';
import { NAME_FONT, PRIMARY_BUTTON, TILE, nameSize } from '@/components/loyalty/styles';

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
  // Lets the bar at the bottom reach the edge of the screen on phones with a
  // home indicator; the bar and the page pad themselves by the safe area.
  viewportFit: 'cover',
};

/**
 * The customer's loyalty card, laid out like a wallet app: a cream page with
 * everything else in plum, and four screens behind the bar at the bottom.
 *
 *   Card     the passbook (name, level, months ring, QR), next medicine day,
 *            whether the shop is open, Order my medicines, four shortcuts,
 *            reminders, and the add-to-home-screen tip
 *   Shop     ordering with the saved medicines list, the medicine check,
 *            call / directions / lab test / doctor, and opening hours
 *   Rewards  the fourteen months in full, rewards, member offers, invite
 *   Family   the other cards kept on this phone
 */

/** Small light text on the plum passbook. */
const ON_PLUM_QUIET = 'text-[#E3D3DE]';

const SHORTCUT =
  'flex scroll-mt-24 flex-col items-center gap-1.5 rounded-2xl text-center text-[0.8125rem] font-medium leading-tight';
const SHORTCUT_ICON = 'grid h-[3.25rem] w-[3.25rem] place-items-center rounded-full border border-plum-deep/30 text-plum';

const ROW = 'flex min-h-[4rem] items-center gap-3.5 border-b border-plum-deep/10 px-5 py-3 last:border-b-0 active:bg-plum-deep/[0.06]';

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

/** The two lines that say where this month stands. */
function statusText(status: ReturnType<typeof cardStatus>, s: CardStrings): { title: string; detail: string } {
  const pct = LOYALTY_DISCOUNT_PERCENT;
  const n = status.thisMonthPosition;

  if (status.thisMonthDiscount > 0) {
    return {
      title: fill(status.state === 'done' ? s.discountDoneTitle : s.discountDueTitle, { pct }),
      detail: fill(status.state === 'done' ? s.discountDoneDetail : s.discountDueDetail, { pct, n }),
    };
  }
  if (status.state === 'done') {
    const left = STREAK_MONTHS - n;
    return {
      title: fill(s.doneTitle, { n, total: STREAK_MONTHS }),
      detail:
        left === 0
          ? fill(s.doneNextDiscount, { pct })
          : left === 1
            ? fill(s.doneMoreOne, { pct })
            : fill(s.doneMoreMany, { pct, left }),
    };
  }
  if (status.state === 'due') return { title: fill(s.dueTitle, { n }), detail: s.dueDetail };
  return {
    title: status.streakBroken ? s.startAgainTitle : fill(s.startTitle, { total: STREAK_MONTHS }),
    detail: status.streakBroken ? s.brokenDetail : s.startDetail,
  };
}

/** Months done out of twelve, as a ring on the passbook. */
function ProgressRing({ done, total, label }: { done: number; total: number; label: string }) {
  const r = 32;
  const around = 2 * Math.PI * r;
  return (
    <div role="img" aria-label={label} className="relative h-[4.75rem] w-[4.75rem] shrink-0">
      <svg viewBox="0 0 76 76" className="h-full w-full" aria-hidden>
        <circle cx="38" cy="38" r={r} fill="none" stroke="#FFFFFF" strokeOpacity="0.2" strokeWidth="7" />
        {done > 0 && (
          <circle
            cx="38"
            cy="38"
            r={r}
            fill="none"
            stroke="#FAF6F0"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={`${((around * done) / total).toFixed(1)} ${around.toFixed(1)}`}
            transform="rotate(-90 38 38)"
          />
        )}
      </svg>
      <p aria-hidden className="absolute inset-0 grid place-items-center text-[1.0625rem] font-semibold tabular-nums">
        <span>
          {done}
          <span className={`font-normal ${ON_PLUM_QUIET}`}>/{total}</span>
        </span>
      </p>
    </div>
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
  const counted = monthsCounted(status);
  const origin = requestOrigin();
  const path = cardPath(customer.card_token);
  const cardUrl = `${origin}${path}`;
  const joinUrl = `${origin}${joinPath(customer.referral_code)}`;
  // Always black on white: that is what the counter's scanner reads best.
  const qr = await qrSvg(cardUrl, { dark: '#1F1A1F', light: '#FFFFFF', margin: 0 });

  // Staff who open a card on the shop phone get a shortcut into the panel.
  const {
    data: { user },
  } = await createClient().auth.getUser();

  const medicineDay = nextMedicineDay(visits[0]);
  const text = statusText(status, s);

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

  const dayAndMonth = (date: string, month: 'long' | 'short') =>
    new Intl.DateTimeFormat(locale === 'te' ? 'te-IN' : 'en-IN', { day: 'numeric', month, timeZone: 'UTC' }).format(
      new Date(`${date}T00:00:00Z`)
    );
  // "8 January" fits the tile; "28 September" does not, so long months are shortened.
  const medicineDate = medicineDay
    ? dayAndMonth(medicineDay.date, 'long').length > 11
      ? dayAndMonth(medicineDay.date, 'short')
      : dayAndMonth(medicineDay.date, 'long')
    : '';
  const medicineNote = !medicineDay
    ? ''
    : medicineDay.daysLeft > 1
      ? fill(s.medDayDaysLeft, { n: medicineDay.daysLeft })
      : medicineDay.daysLeft === 1
        ? s.medDayTomorrow
        : medicineDay.daysLeft === 0
          ? dict.common.today
          : s.medDayPassedShort;

  const orderButton = {
    cardPath: path,
    whatsapp: shopWhatsApp,
    label: s.orderButton,
    text: fill(s.orderText, { name: customer.name }),
    listTitle: s.medsInOrder,
  };
  const statusWords = { status: dict.status, days: dict.common.days };
  const labTestLink = whatsappLink(shopWhatsApp, fill(s.labTestText, { name: customer.name }));
  const mapsLink = getMapsUrl(settings.shop_address);

  /* ------------------------------------------------------------------ */
  /* Card                                                                */
  /* ------------------------------------------------------------------ */
  const cardPanel = (
    <>
      <section
        aria-label={`${s.passbook} — ${levelName}`}
        className="relative rounded-[1.375rem] bg-plum-deep text-bg shadow-[0_24px_44px_-22px_rgba(74,30,66,0.6)]"
      >
        <div className="px-[1.375rem] pb-[1.125rem] pt-[1.375rem]">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <h1
                className="break-words text-balance font-serif font-medium leading-[1.1] tracking-[-0.02em] text-bg"
                style={{ ...NAME_FONT, ...nameSize(customer.name) }}
              >
                {customer.name}
              </h1>
              <p className={`eyebrow mt-2.5 font-semibold ${ON_PLUM_QUIET}`}>{levelName}</p>
            </div>
            <ProgressRing
              done={Math.min(counted, STREAK_MONTHS)}
              total={STREAK_MONTHS}
              label={fill(s.ringAria, { n: Math.min(counted, STREAK_MONTHS), total: STREAK_MONTHS })}
            />
          </div>
          <p className="mt-4 text-[0.9375rem] font-semibold leading-snug">{text.title}</p>
          <p className={`mt-0.5 text-[0.875rem] leading-[1.45] ${ON_PLUM_QUIET}`}>{text.detail}</p>
        </div>

        {/* Tear line, with a notch cut into each edge of the passbook */}
        <div aria-hidden className="relative mx-3.5 border-t-2 border-dashed border-white/40">
          <span className="absolute -left-[1.625rem] -top-[0.8125rem] h-6 w-6 rounded-full bg-bg" />
          <span className="absolute -right-[1.625rem] -top-[0.8125rem] h-6 w-6 rounded-full bg-bg" />
        </div>

        <div className="flex items-center gap-[1.125rem] px-[1.375rem] pb-5 pt-[1.125rem]">
          <CardQr
            svg={qr}
            name={customer.name}
            strings={{ enlarge: s.qrEnlarge, showAtCounter: s.showAtCounter, close: s.qrClose }}
          />
          <div className="min-w-0">
            <p className="text-[1rem] font-semibold leading-[1.3]">{s.showAtCounter}</p>
            <p className={`mt-1.5 text-[0.8125rem] leading-snug ${ON_PLUM_QUIET}`}>{s.qrEnlarge}</p>
            <p className={`mt-2.5 text-[0.75rem] ${ON_PLUM_QUIET}`}>{s.friendCode}</p>
            <p className="mt-0.5 text-[0.875rem] font-medium tracking-[0.06em]">{customer.referral_code}</p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-2.5">
        <div className={`${TILE} px-4 py-3`}>
          {medicineDay ? (
            <>
              <p className="text-[0.75rem] text-plum">{s.medDayLabel}</p>
              <p className="mt-1 font-serif text-[1.3125rem] font-medium leading-tight tracking-[-0.015em]">
                {medicineDate}
              </p>
              <p className="mt-0.5 text-[0.8125rem] text-plum">{medicineNote}</p>
            </>
          ) : (
            <>
              <p className="text-[0.75rem] text-plum">{s.memberSince}</p>
              <p className="mt-1 font-serif text-[1.125rem] font-medium leading-tight tracking-[-0.015em]">{member}</p>
            </>
          )}
        </div>
        <CardShopStatus variant="tile" label={s.shopTile} schedule={schedule} words={statusWords} />
      </div>

      <CardOrderButton id="card-order" {...orderButton} />

      <div className="grid grid-cols-4 gap-2">
        <a id="card-call" href={telLink(shopPhone)} className={SHORTCUT}>
          <span className={SHORTCUT_ICON}>
            <Phone className="h-[1.375rem] w-[1.375rem]" aria-hidden />
          </span>
          {s.callShop}
        </a>
        <a href={mapsLink} target="_blank" rel="noopener noreferrer" className={SHORTCUT}>
          <span className={SHORTCUT_ICON}>
            <MapPin className="h-[1.375rem] w-[1.375rem]" aria-hidden />
          </span>
          {s.directions}
        </a>
        <a href={labTestLink} target="_blank" rel="noopener noreferrer" className={SHORTCUT}>
          <span className={SHORTCUT_ICON}>
            <FlaskConical className="h-[1.375rem] w-[1.375rem]" aria-hidden />
          </span>
          {s.labTest}
        </a>
        <Link href="/doctors" className={SHORTCUT}>
          <span className={SHORTCUT_ICON}>
            <Stethoscope className="h-[1.375rem] w-[1.375rem]" aria-hidden />
          </span>
          {s.doctor}
        </Link>
      </div>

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

      <AddToHome
        cardPath={path}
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
    </>
  );

  /* ------------------------------------------------------------------ */
  /* Shop                                                                */
  /* ------------------------------------------------------------------ */
  const shopPanel = (
    <>
      <div>
        <h2 className="font-serif text-[1.625rem] font-medium leading-tight tracking-[-0.02em] text-plum-deep">{s.shopTitle}</h2>
        <div className="mt-2 min-h-[1.5rem] text-plum">
          <CardShopStatus schedule={schedule} words={statusWords} />
        </div>
      </div>

      <section className={`${TILE} p-5`}>
        <CardOrderButton {...orderButton} />
        <p className="mt-2 text-[0.8125rem] leading-relaxed text-plum">{s.orderHint}</p>
        <div className="mt-5 border-t border-plum-deep/15 pt-5">
          <CardMedicines
            cardPath={path}
            strings={{
              title: s.medsTitle,
              empty: s.medsEmpty,
              privacy: s.medsPrivacy,
              addPlaceholder: s.medsAddPlaceholder,
              add: s.medsAdd,
              remove: s.medsRemove,
            }}
          />
        </div>
      </section>

      <section className={`${TILE} p-5`}>
        <CardMedicineSearch
          cardPath={path}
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
      </section>

      <nav aria-label={s.shopTitle} className={`${TILE} overflow-hidden`}>
        <a href={telLink(shopPhone)} className={ROW}>
          <Phone className="h-5 w-5 shrink-0 text-plum" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block text-[1rem] font-medium">{s.callShop}</span>
            <span className="block text-[0.8125rem] text-plum" lang="en">
              {shopPhone}
            </span>
          </span>
          <ChevronRight className="h-5 w-5 shrink-0 text-plum-soft" aria-hidden />
        </a>
        <a href={mapsLink} target="_blank" rel="noopener noreferrer" className={ROW}>
          <MapPin className="h-5 w-5 shrink-0 text-plum" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block text-[1rem] font-medium">{s.directions}</span>
            <span className="block text-[0.8125rem] leading-snug text-plum" lang="en">
              {SHOP_ADDRESS_LINES.slice(1).join(', ')}
            </span>
          </span>
          <ChevronRight className="h-5 w-5 shrink-0 text-plum-soft" aria-hidden />
        </a>
        <a href={labTestLink} target="_blank" rel="noopener noreferrer" className={ROW}>
          <FlaskConical className="h-5 w-5 shrink-0 text-plum" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block text-[1rem] font-medium">{s.labTest}</span>
            <span className="block text-[0.8125rem] leading-snug text-plum">{s.labNote}</span>
          </span>
          <ChevronRight className="h-5 w-5 shrink-0 text-plum-soft" aria-hidden />
        </a>
        <Link href="/doctors" className={ROW}>
          <Stethoscope className="h-5 w-5 shrink-0 text-plum" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block text-[1rem] font-medium">{s.doctor}</span>
            <span className="block text-[0.8125rem] leading-snug text-plum">{s.doctorNote}</span>
          </span>
          <ChevronRight className="h-5 w-5 shrink-0 text-plum-soft" aria-hidden />
        </Link>
      </nav>

      <section className={`${TILE} p-5`}>
        <p className="eyebrow">{dict.contact.shopHours}</p>
        <ul className="mt-3 space-y-1.5 text-[0.9375rem]">
          {formatHoursSegments(schedule, dict).map((seg) => (
            <li key={seg.label} className="flex items-baseline justify-between gap-4">
              <span className="font-medium">{seg.label}</span>
              <span className="whitespace-nowrap text-plum">{seg.hours}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );

  /* ------------------------------------------------------------------ */
  /* Rewards                                                             */
  /* ------------------------------------------------------------------ */
  const rewardsPanel = (
    <>
      <section className={`${TILE} p-5`}>
        <p className="eyebrow">{s.monthlyVisits}</p>
        <h2 className="mt-2 font-serif text-[1.375rem] font-medium leading-tight tracking-[-0.015em] text-plum-deep">{text.title}</h2>
        <p className="mt-1 text-[0.9375rem] text-plum">{text.detail}</p>
        <StreakMeter
          tone="plum"
          className="mt-5"
          completed={counted}
          current={status.thisMonthPosition}
          offLabel={fill(s.pctOff, { pct: LOYALTY_DISCOUNT_PERCENT })}
        />
        {nextLevelNote && <p className="mt-4 text-[0.875rem] font-semibold text-plum-deep">{nextLevelNote}</p>}
        <p className="mt-3 text-[0.8125rem] leading-relaxed text-plum">
          {fill(s.rules, { total: STREAK_MONTHS, pct: LOYALTY_DISCOUNT_PERCENT })}
        </p>
      </section>

      {(available.length > 0 || waitingFriends.length > 0) && (
        <section className={`${TILE} p-5`}>
          <p className="eyebrow">{s.yourRewards}</p>
          <ul className="mt-3 space-y-3">
            {available.map((r) => (
              <li key={r.id} className="flex items-start gap-3 rounded-xl bg-plum-deep p-4 text-bg">
                <Gift className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
                <div>
                  <p className="font-semibold">{fill(s.rewardLine, { pct: r.percent, item: itemName(r.item) })}</p>
                  <p className={`mt-0.5 text-[0.8125rem] ${ON_PLUM_QUIET}`}>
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
              <li key={f.id} className="flex items-start gap-3 rounded-xl bg-bg p-4">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-plum" aria-hidden />
                <div>
                  <p className="font-medium">{fill(s.friendJoined, { name: firstName(f.name) })}</p>
                  <p className="mt-0.5 text-[0.8125rem] text-plum">{fill(s.friendPending, { pct: REFERRER_PERCENT })}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Offers from the shop — edited in Admin › Loyalty cards › Offers */}
      {offers.length > 0 && (
        <section className={`${TILE} p-5`}>
          <div className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-plum" aria-hidden />
            <p className="eyebrow">{s.offersTitle}</p>
          </div>
          <ul className="mt-3 space-y-3">
            {offers.map((o) => {
              const title = (locale === 'te' && o.title_te?.trim()) || o.title_en;
              const body = (locale === 'te' && o.body_te?.trim()) || o.body_en?.trim() || '';
              const until = o.ends_on ? dayAndMonth(o.ends_on, 'long') : null;
              return (
                <li key={o.id} className="rounded-xl bg-bg p-4">
                  <p className="font-serif text-[1.125rem] font-medium leading-snug tracking-[-0.01em]">{title}</p>
                  {body && <p className="mt-1 whitespace-pre-line text-[0.9375rem] leading-relaxed text-plum">{body}</p>}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    <a
                      href={whatsappLink(shopWhatsApp, fill(s.offerWhatsAppText, { title }))}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-1.5 text-[0.9375rem] font-semibold text-plum-deep"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden /> {s.askOnWhatsApp}
                    </a>
                    {until && <span className="text-[0.8125rem] text-plum">{fill(s.offerUntil, { date: until })}</span>}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className={`${TILE} p-5`}>
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-plum" aria-hidden />
          <p className="eyebrow">{s.inviteTitle}</p>
        </div>
        <p className="mt-2 text-[0.9375rem] leading-relaxed">
          <Emphasised text={fill(s.inviteBody, { friend: FRIEND_PERCENT, you: REFERRER_PERCENT })} />
        </p>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(fill(s.inviteText, { pct: FRIEND_PERCENT, url: joinUrl }))}`}
          target="_blank"
          rel="noopener noreferrer"
          className={`mt-4 ${PRIMARY_BUTTON}`}
        >
          <MessageCircle className="h-5 w-5" aria-hidden /> {s.share}
        </a>
        <p className="mt-3 text-center text-[0.8125rem] text-plum">
          {s.friendCode}: <span className="font-semibold tracking-[0.06em] text-plum-deep">{customer.referral_code}</span>
          {friends.length > 0 && (
            <>
              {' · '}
              {friends.length === 1 ? s.friendsJoinedOne : fill(s.friendsJoinedMany, { n: friends.length })}
            </>
          )}
        </p>
      </section>
    </>
  );

  /* ------------------------------------------------------------------ */
  /* Family                                                              */
  /* ------------------------------------------------------------------ */
  const familyPanel = (
    <FamilyCards
      cardPath={path}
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
  );

  return (
    <main className={`loyalty-page min-h-[100dvh] bg-bg text-plum-deep${locale === 'te' ? ' lang-te' : ''}`}>
      {user && (
        <Link
          href={`/admin/loyalty/${customer.id}`}
          className="flex items-center justify-center gap-2 bg-plum px-4 py-3 text-[0.875rem] font-medium text-bg"
        >
          <ShieldCheck className="h-4 w-4" /> Staff: open this card in the panel
        </Link>
      )}

      <CardShortcut />

      <div className="mx-auto flex w-full max-w-md flex-col gap-4 px-5 pb-[calc(6.75rem+env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))]">
        <header className="flex min-h-11 items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-serif text-[0.9375rem] font-medium leading-tight tracking-[-0.01em] min-[380px]:text-[1rem]" lang="en" style={NAME_FONT}>
              The Pharma Generic House
            </p>
            <p className="eyebrow mt-1 font-semibold">{s.passbook}</p>
          </div>
          <CardLanguageToggle locale={locale} label={s.switchTo} ariaLabel={s.switchAria} />
        </header>

        <CardTabs
          ariaLabel={s.tabsAria}
          tabs={[
            { id: 'card', label: s.tabCard, panel: cardPanel },
            { id: 'shop', label: s.tabShop, panel: shopPanel },
            { id: 'rewards', label: s.tabRewards, badge: available.length, panel: rewardsPanel },
            { id: 'family', label: s.tabFamily, panel: familyPanel },
          ]}
        />
      </div>
    </main>
  );
}
