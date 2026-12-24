/**
 * Loyalty & referral card — the rules, kept free of any database or React
 * code so they can be read (and tested) on their own. Migration 0021 holds
 * the tables; lib/loyalty-server.ts does the reads and writes.
 *
 * MONTHLY LOYALTY
 *   - One visit counts per calendar month (shop time, Asia/Kolkata). A second
 *     purchase in the same month does not add another month.
 *   - The months must run in a row. Missing a calendar month sends the count
 *     back to the start: the next visit is month 1 again.
 *   - Months 1–12 build the streak. Months 13 and 14 get 50% off the whole
 *     bill (every purchase in that month).
 *   - After month 14 a new cycle starts at month 1.
 *
 * REFERRALS
 *   - A friend joins with a referrer's code. The friend must be a new phone
 *     number (phone is unique on loyalty_customers).
 *   - The friend gets 60% off one protein powder, any brand, straight away.
 *   - The referrer gets 80% off one protein powder once the friend makes a
 *     first purchase (first recorded visit, or first reward redeemed).
 *   - No limit on how many friends one person can refer. Rewards don't expire.
 */

export const STREAK_MONTHS = 12;
export const CYCLE_MONTHS = 14;
export const LOYALTY_DISCOUNT_PERCENT = 50;
export const REFERRER_PERCENT = 80;
export const FRIEND_PERCENT = 60;
export const REWARD_ITEM = 'Protein powder';

export type RewardKind = 'friend_welcome' | 'referral_bonus';
export type RewardStatus = 'available' | 'redeemed';
export type CustomerSource = 'counter' | 'staff' | 'referral';

export interface LoyaltyCustomer {
  id: string;
  name: string;
  phone: string;
  card_token: string;
  referral_code: string;
  referred_by: string | null;
  phone_confirmed: boolean;
  source: CustomerSource;
  created_at: string;
}

export interface LoyaltyVisit {
  id: string;
  customer_id: string;
  /** First day of the month in shop time, 'YYYY-MM-01'. */
  visit_month: string;
  /** 1–14 within the current cycle. */
  cycle_position: number;
  discount_percent: number;
  recorded_at: string;
}

export interface LoyaltyReward {
  id: string;
  customer_id: string;
  kind: RewardKind;
  percent: number;
  item: string;
  friend_id: string | null;
  status: RewardStatus;
  created_at: string;
  redeemed_at: string | null;
}

/** An offer shown on every member's card; edited in /admin/loyalty/offers. */
export interface LoyaltyOffer {
  id: string;
  title_en: string;
  title_te: string | null;
  body_en: string | null;
  body_te: string | null;
  is_active: boolean;
  /** Last day it shows, 'YYYY-MM-DD' in shop time; null = until switched off. */
  ends_on: string | null;
  sort_order: number;
  created_at: string;
}

/** A member who came in last month and has not come in yet this month. */
export interface DueMember {
  id: string;
  name: string;
  phone: string;
  card_token: string;
  /** The month of the cycle a visit this month would count as (2–14, or 1). */
  position: number;
  /** 50 when that month is a discount month, else 0. */
  discount: number;
}

/** A member who is due a reminder today — see `reminderFor`. */
export interface TodayMember extends DueMember {
  kind: 'own_day' | 'day11' | 'streak';
  /** True when a phone has reminders on, so the 10 AM notification already went. */
  onPhone: boolean;
}

/* ------------------------------------------------------------------ */
/* Months in shop time                                                 */
/* ------------------------------------------------------------------ */

/** 'YYYY-MM-01' for the month `now` falls in, in Asia/Kolkata. */
export function shopMonth(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(now);
  const y = parts.find((p) => p.type === 'year')!.value;
  const m = parts.find((p) => p.type === 'month')!.value;
  return `${y}-${m}-01`;
}

/** Today in shop time as 'YYYY-MM-DD'. */
export function shopToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

function monthIndex(month: string): number {
  const [y, m] = month.split('-').map(Number);
  return y * 12 + (m - 1);
}

/** Whole calendar months from `a` to `b` ('YYYY-MM-01' strings). */
export function monthsBetween(a: string, b: string): number {
  return monthIndex(b) - monthIndex(a);
}

/** "December 2026" from 'YYYY-MM-01' (or "డిసెంబర్ 2026" for Telugu). */
export function formatMonth(month: string, locale: 'en' | 'te' = 'en'): string {
  const [y, m] = month.split('-').map(Number);
  return new Intl.DateTimeFormat(locale === 'te' ? 'te-IN' : 'en-IN', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(Date.UTC(y, m - 1, 15)));
}

/** "December" / "డిసెంబర్" from 'YYYY-MM-01'. */
export function monthName(month: string, locale: 'en' | 'te' = 'en'): string {
  const [y, m] = month.split('-').map(Number);
  return new Intl.DateTimeFormat(locale === 'te' ? 'te-IN' : 'en-IN', { month: 'long' }).format(
    new Date(Date.UTC(y, m - 1, 15))
  );
}

/** The month before `month`, as 'YYYY-MM-01'. */
export function previousMonth(month: string): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 2, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-01`;
}

/** 28–31: the last calendar day of `month`. */
export function lastDayOfMonth(month: string): number {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** Day of the month (1–31) in shop time. */
export function shopDay(now: Date = new Date()): number {
  return Number(
    new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', day: 'numeric' }).format(now)
  );
}

/* ------------------------------------------------------------------ */
/* The cycle                                                           */
/* ------------------------------------------------------------------ */

export function discountForPosition(position: number): number {
  return position > STREAK_MONTHS ? LOYALTY_DISCOUNT_PERCENT : 0;
}

/**
 * Where a visit in `month` lands in the cycle, given the customer's most
 * recent earlier visit.
 *
 * - No earlier visit, or a gap of more than one month → 1 (start over).
 * - Earlier visit was last month → one more, wrapping 14 → 1.
 */
export function nextPosition(
  previous: Pick<LoyaltyVisit, 'visit_month' | 'cycle_position'> | null,
  month: string
): number {
  if (!previous) return 1;
  const gap = monthsBetween(previous.visit_month, month);
  if (gap !== 1) return 1;
  return previous.cycle_position >= CYCLE_MONTHS ? 1 : previous.cycle_position + 1;
}

export type CardState =
  /** No visit yet, or the streak broke. Next visit is month 1. */
  | 'start'
  /** Visited last month; a visit this month continues the streak. */
  | 'due'
  /** Already visited this month. */
  | 'done';

export interface CardStatus {
  state: CardState;
  /** Months completed in the current cycle that still count (0–14). */
  completed: number;
  /** The position this month's visit has, or will have if they come in. */
  thisMonthPosition: number;
  /** Discount on purchases this month (0 or 50). */
  thisMonthDiscount: number;
  /** True when a streak existed but a month was missed. */
  streakBroken: boolean;
  /** Months still to go before the 50% months start (0 once there). */
  monthsToDiscount: number;
}

/**
 * The card's state this month, from the customer's visits (any order).
 */
export function cardStatus(visits: Pick<LoyaltyVisit, 'visit_month' | 'cycle_position'>[], now: Date = new Date()): CardStatus {
  const month = shopMonth(now);
  const sorted = [...visits].sort((a, b) => (a.visit_month < b.visit_month ? 1 : -1));
  const latest = sorted[0] ?? null;

  if (latest && latest.visit_month === month) {
    const p = latest.cycle_position;
    return {
      state: 'done',
      completed: p,
      thisMonthPosition: p,
      thisMonthDiscount: discountForPosition(p),
      streakBroken: false,
      monthsToDiscount: Math.max(0, STREAK_MONTHS - p),
    };
  }

  const next = nextPosition(latest, month);
  const alive = latest !== null && monthsBetween(latest.visit_month, month) === 1;
  const completed = alive && latest!.cycle_position < CYCLE_MONTHS ? latest!.cycle_position : 0;
  return {
    state: alive ? 'due' : 'start',
    completed,
    thisMonthPosition: next,
    thisMonthDiscount: discountForPosition(next),
    streakBroken: latest !== null && !alive,
    monthsToDiscount: Math.max(0, STREAK_MONTHS - completed),
  };
}

/* ------------------------------------------------------------------ */
/* Phones, codes, links                                                */
/* ------------------------------------------------------------------ */

/** Ten bare digits for an Indian mobile, or null. */
export function toTenDigits(raw: string): string | null {
  const cleaned = (raw ?? '').replace(/[\s\-+()]/g, '');
  const m = cleaned.match(/^(?:91)?([6-9]\d{9})$/);
  return m ? m[1] : null;
}

/** "98850 67198" for display. */
export function formatPhone(ten: string): string {
  return ten.length === 10 ? `${ten.slice(0, 5)} ${ten.slice(5)}` : ten;
}

/** "Ravi Kumar" → "Ravi". */
export function firstName(name: string): string {
  return (name ?? '').trim().split(/\s+/)[0] ?? '';
}

/**
 * Referral code stem from a name: up to five Latin letters, uppercase. Names
 * typed in Telugu (or anything with no Latin letters) fall back to "PGH".
 */
export function codeStem(name: string): string {
  const letters = (name ?? '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);
  return letters.length >= 2 ? letters : 'PGH';
}

/** Normalise what a customer types: "ravi-4821", " RAVI4821 " → "RAVI4821". */
export function normaliseCode(raw: string): string {
  return (raw ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** Pull a card token out of a scanned QR (a full card URL or a bare token). */
export function tokenFromScan(text: string): string | null {
  const t = (text ?? '').trim();
  const fromUrl = t.match(/\/card\/([A-Za-z0-9_-]{16,64})/);
  if (fromUrl) return fromUrl[1];
  if (/^[A-Za-z0-9_-]{16,64}$/.test(t)) return t;
  return null;
}

export function cardPath(token: string): string {
  return `/card/${token}`;
}

export function joinPath(code?: string): string {
  return code ? `/join?ref=${encodeURIComponent(code)}` : '/join';
}

export function cardWhatsAppText(name: string, cardUrl: string): string {
  const who = firstName(name);
  return (
    `Hello${who ? ` ${who}` : ''}, here is your loyalty card from The Pharma Generic House.\n\n` +
    `${cardUrl}\n\n` +
    `Open it and tap "Add to Home Screen" to keep it on your phone. ` +
    `Show the QR at the counter each month — 12 months in a row and your next 2 months are 50% off.`
  );
}

export function inviteWhatsAppText(joinUrl: string): string {
  return (
    `I buy my medicines at The Pharma Generic House, Governerpeta, Vijayawada. ` +
    `Join with my link and get ${FRIEND_PERCENT}% off a protein powder:\n\n${joinUrl}`
  );
}

/* ------------------------------------------------------------------ */
/* Card levels                                                         */
/* ------------------------------------------------------------------ */

/**
 * The card changes colour as the streak grows:
 *   plum   months 0–5
 *   silver months 6–11
 *   gold   months 12–14 (the twelfth month and the two 50% months)
 * A broken streak, or a new cycle after month 14, goes back to plum.
 */
export type CardLevel = 'plum' | 'silver' | 'gold';
export const SILVER_FROM = 6;
export const GOLD_FROM = 12;

/** Months that count in the live streak right now (0–14). */
export function monthsCounted(status: Pick<CardStatus, 'state' | 'completed' | 'thisMonthPosition'>): number {
  return status.state === 'done' ? status.thisMonthPosition : status.completed;
}

export function cardLevel(status: Pick<CardStatus, 'state' | 'completed' | 'thisMonthPosition'>): CardLevel {
  const n = monthsCounted(status);
  return n >= GOLD_FROM ? 'gold' : n >= SILVER_FROM ? 'silver' : 'plum';
}

/* ------------------------------------------------------------------ */
/* Monthly reminders                                                   */
/* ------------------------------------------------------------------ */

/**
 * Which reminder, if any, a member's phone gets today. At most one a day.
 *
 *   own_day  "Today is your medicine day" — the same day of the month as
 *            their last purchase (the 31st becomes the last day of a
 *            shorter month).
 *   day11    "You haven't picked up your medicines this month yet" — on the
 *            11th, to everyone who did not come in during the first ten days.
 *   streak   "Month N is waiting, visit by the 31st" — on the 27th, only to
 *            members who came in last month, so a streak is at stake.
 *
 * Nobody is reminded once they have come in this month. A member who has not
 * bought anything for more than LAPSED_AFTER_MONTHS months stops getting
 * reminders, so someone who has moved away is not pinged for ever; a member
 * who has never bought gets only the 11th reminder, from the month after
 * they joined.
 */
export type ReminderKind = 'own_day' | 'day11' | 'streak';
export const FOLLOW_UP_DAY = 11;
export const STREAK_DAY = 27;
export const LAPSED_AFTER_MONTHS = 3;

export interface ReminderInput {
  /** Their most recent visit, or null if they have never bought. */
  latest: { visit_month: string; cycle_position: number; recorded_at: string } | null;
  /** When the card was made (ISO timestamp). */
  joined_at: string;
}

export interface ReminderPlan {
  kind: ReminderKind;
  /** Month of the cycle a visit this month would count as. */
  position: number;
  /** 50 when that month is a discount month, else 0. */
  discount: number;
}

/** The day of the month this member usually buys on, fitted to `month`. */
export function usualDay(recordedAt: string, month: string): number {
  return Math.min(shopDay(new Date(recordedAt)), lastDayOfMonth(month));
}

export function reminderFor(member: ReminderInput, now: Date = new Date()): ReminderPlan | null {
  const month = shopMonth(now);
  const day = shopDay(now);
  const { latest } = member;

  if (!latest) {
    // Never bought: one nudge on the 11th, but not in the month they joined.
    if (day !== FOLLOW_UP_DAY || shopMonth(new Date(member.joined_at)) === month) return null;
    return { kind: 'day11', position: 1, discount: 0 };
  }

  const since = monthsBetween(latest.visit_month, month);
  if (since <= 0) return null; // already came in this month
  if (since > LAPSED_AFTER_MONTHS) return null;

  const position = nextPosition(latest, month);
  const plan = (kind: ReminderKind): ReminderPlan => ({ kind, position, discount: discountForPosition(position) });

  if (day === STREAK_DAY && since === 1) return plan('streak');
  if (day === usualDay(latest.recorded_at, month)) return plan('own_day');
  if (day === FOLLOW_UP_DAY) return plan('day11');
  return null;
}

/**
 * The member's next medicine day, shown on their card: the same day of the
 * month as their last purchase (the 31st becomes the last day of a shorter
 * month) — the day the "today is your medicine day" reminder goes out.
 *
 * Already came in this month → the day falls next month. Not yet → it is
 * this month's, and `daysLeft` goes negative once it has passed. Nothing for
 * a member who has never bought, or not for more than LAPSED_AFTER_MONTHS.
 */
export interface MedicineDay {
  /** 'YYYY-MM-DD' in shop time. */
  date: string;
  /** 0 today, 1 tomorrow, negative once the day has passed. */
  daysLeft: number;
}

export function nextMedicineDay(
  latest: Pick<LoyaltyVisit, 'visit_month' | 'recorded_at'> | null | undefined,
  now: Date = new Date()
): MedicineDay | null {
  if (!latest) return null;
  const month = shopMonth(now);
  const since = monthsBetween(latest.visit_month, month);
  if (since > LAPSED_AFTER_MONTHS) return null;

  let target = month;
  if (since <= 0) {
    const [y, m] = month.split('-').map(Number);
    const next = new Date(Date.UTC(y, m, 1));
    target = `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, '0')}-01`;
  }
  const date = `${target.slice(0, 8)}${String(usualDay(latest.recorded_at, target)).padStart(2, '0')}`;
  const daysLeft = Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${shopToday(now)}T00:00:00Z`)) / 86_400_000);
  return { date, daysLeft };
}

/** The month `n` months before `month` ('YYYY-MM-01'). */
export function monthsBefore(month: string, n: number): string {
  let m = month;
  for (let i = 0; i < n; i++) m = previousMonth(m);
  return m;
}

/**
 * What staff send on WhatsApp to a member who has not come in yet this month.
 * English first, then Telugu, so it reads for everyone.
 */
export function reminderWhatsAppText(
  name: string,
  position: number,
  month: string,
  cardUrl: string
): string {
  const who = firstName(name);
  const day = lastDayOfMonth(month);
  const discount = discountForPosition(position) > 0;
  const en = discount
    ? `your ${LOYALTY_DISCOUNT_PERCENT}% off month is here. Visit us by ${day} ${monthName(month)} to use it.`
    : `month ${position} of your loyalty card is waiting. Visit us by ${day} ${monthName(month)} to keep your streak.`;
  const te = discount
    ? `మీ ${LOYALTY_DISCOUNT_PERCENT}% తగ్గింపు నెల వచ్చేసింది. ${monthName(month, 'te')} ${day} లోపు రండి.`
    : `మీ లాయల్టీ కార్డ్ ${position}వ నెల మిగిలి ఉంది. మీ వరుస కొనసాగాలంటే ${monthName(month, 'te')} ${day} లోపు రండి.`;
  return (
    `Hello${who ? ` ${who}` : ''}, ${en}\n\n${te}\n\n` +
    `The Pharma Generic House\n${cardUrl}`
  );
}
