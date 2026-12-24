/**
 * Reminder notifications to members' phones.
 *
 * SERVER ONLY — reads the VAPID private key. Called once a day by the cron
 * route. Which reminder a member gets on a given day (their own medicine
 * day, the 11th, or the 27th) is decided by `reminderFor` in lib/loyalty.ts;
 * this module gathers the members and does the sending.
 *
 * Only members who turned reminders on from their card can be reached, so
 * the work starts from the saved phone subscriptions rather than from every
 * member.
 */

import { setVapidDetails, sendNotification as sendPush } from 'web-push';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  LOYALTY_DISCOUNT_PERCENT,
  cardPath,
  firstName,
  lastDayOfMonth,
  monthName,
  reminderFor,
  reminderWhatsAppText,
  shopMonth,
  type ReminderInput,
  type ReminderKind,
  type ReminderPlan,
} from '@/lib/loyalty';
import { cardStrings, fill, type CardLocale } from '@/lib/loyalty-i18n';
import { SHOP_NAME } from '@/lib/constants';

export interface ReminderRun {
  /** Members with reminders turned on (on at least one phone). */
  members: number;
  /** Of those, how many are due a reminder today, by kind. */
  due: Record<ReminderKind, number>;
  sent: number;
  failed: number;
  /** Subscriptions the browser had thrown away, now deleted. */
  removed: number;
  /** Set when nothing could be sent at all. */
  note?: string;
}

interface StoredSub {
  id: string;
  customer_id: string;
  endpoint: string;
  keys: { p256dh: string; auth: string };
  locale: string;
}

export function reminderBody(plan: ReminderPlan, month: string, locale: CardLocale): string {
  const s = cardStrings(locale);
  const params = {
    n: plan.position,
    pct: LOYALTY_DISCOUNT_PERCENT,
    day: lastDayOfMonth(month),
    month: monthName(month, locale),
  };
  if (plan.kind === 'streak') return fill(plan.discount > 0 ? s.pushDiscount : s.pushDue, params);
  if (plan.kind === 'own_day') return fill(plan.discount > 0 ? s.pushOwnDayDiscount : s.pushOwnDay, params);
  return s.pushDay11;
}

/**
 * What the phone is sent for one reminder.
 *
 * `shared` is true when the phone holds reminders for more than one card (a
 * family): the message then starts with whose it is. Each card has its own
 * tag, so two family reminders on one phone both stay on screen instead of
 * the second replacing the first.
 */
export function reminderPayload(opts: {
  plan: ReminderPlan;
  month: string;
  locale: CardLocale;
  name: string;
  cardToken: string;
  customerId: string;
  shared: boolean;
}): { title: string; body: string; url: string; tag: string } {
  const who = opts.shared ? firstName(opts.name) : '';
  return {
    title: SHOP_NAME,
    body: `${who ? `${who}: ` : ''}${reminderBody(opts.plan, opts.month, opts.locale)}`,
    url: cardPath(opts.cardToken),
    tag: `pgh-card-${opts.customerId.slice(0, 8)}`,
  };
}

/**
 * The same reminder as a WhatsApp message for staff to send from the shop
 * phone: English first, then Telugu, the wording the phone notification uses.
 */
export function staffReminderText(plan: ReminderPlan, name: string, month: string, cardUrl: string): string {
  if (plan.kind === 'streak') return reminderWhatsAppText(name, plan.position, month, cardUrl);
  const who = firstName(name);
  return (
    `Hello${who ? ` ${who}` : ''},\n\n` +
    `${reminderBody(plan, month, 'en')}\n\n${reminderBody(plan, month, 'te')}\n\n` +
    `The Pharma Generic House\n${cardUrl}`
  );
}

export interface TestRun {
  /** Phones with reminders on for this card. */
  phones: number;
  sent: number;
  failed: number;
  /** Phones that had switched reminders off; their saved entry is removed. */
  removed: number;
  /** True when the site has no notification keys, so nothing can be sent. */
  notSetUp?: boolean;
}

/** A one-off message staff send to one card's phones. */
export type CardMessage = 'test' | 'ready';

/**
 * What a one-off message says on the phone. As with reminders, a phone that
 * holds several family cards is told whose message it is, and each kind has
 * its own tag so it never replaces a reminder that is still on screen.
 */
export function cardMessagePayload(opts: {
  kind: CardMessage;
  locale: CardLocale;
  name: string;
  cardToken: string;
  customerId: string;
  shared: boolean;
}): { title: string; body: string; url: string; tag: string } {
  const s = cardStrings(opts.locale);
  const who = opts.shared ? firstName(opts.name) : '';
  return {
    title: SHOP_NAME,
    body: `${who ? `${who}: ` : ''}${opts.kind === 'ready' ? s.pushReady : s.pushTest}`,
    url: cardPath(opts.cardToken),
    tag: opts.kind === 'ready' ? `pgh-card-ready-${opts.customerId.slice(0, 8)}` : 'pgh-card-test',
  };
}

/**
 * "Your medicines are ready" as a WhatsApp message, for a customer whose
 * phone has no reminders on. English first, then Telugu.
 */
export function orderReadyWhatsAppText(name: string): string {
  const who = firstName(name);
  return (
    `Hello${who ? ` ${who}` : ''},\n\n` +
    `${cardStrings('en').pushReady}\n\n${cardStrings('te').pushReady}\n\n` +
    'The Pharma Generic House'
  );
}

/** Send one message to every phone that has reminders on for a card. */
async function pushToCard(db: SupabaseClient, customerId: string, kind: CardMessage): Promise<TestRun> {
  const run: TestRun = { phones: 0, sent: 0, failed: 0, removed: 0 };

  const [{ data: customer, error: cErr }, { data: subs, error: sErr }] = await Promise.all([
    db.from('loyalty_customers').select('name, card_token').eq('id', customerId).maybeSingle(),
    db.from('loyalty_push_subscriptions').select('id, customer_id, endpoint, keys, locale').eq('customer_id', customerId),
  ]);
  if (cErr) throw new Error(cErr.message);
  if (sErr) throw new Error(sErr.message);
  const card = customer as { name: string | null; card_token: string } | null;
  const phones = (subs as StoredSub[] | null) ?? [];
  if (!card?.card_token) throw new Error('Card not found');
  run.phones = phones.length;
  if (phones.length === 0) return run;

  if (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) {
    run.notSetUp = true;
    return run;
  }
  setVapidDetails(
    process.env.VAPID_SUBJECT || 'mailto:usalapati@yahoo.com',
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );

  // Which of these phones also hold another family member's card.
  const sharedPhones = new Set<string>();
  const { data: others } = await db
    .from('loyalty_push_subscriptions')
    .select('customer_id, endpoint')
    .in('endpoint', phones.map((p) => p.endpoint));
  for (const o of (others as { customer_id: string; endpoint: string }[] | null) ?? []) {
    if (o.customer_id !== customerId) sharedPhones.add(o.endpoint);
  }

  const dead: string[] = [];
  await Promise.all(
    phones.map(async (sub) => {
      const payload = JSON.stringify(
        cardMessagePayload({
          kind,
          locale: sub.locale === 'te' ? 'te' : 'en',
          name: card.name ?? '',
          cardToken: card.card_token,
          customerId,
          shared: sharedPhones.has(sub.endpoint),
        })
      );
      try {
        // A test is only useful now; "ready" is worth delivering all day.
        await sendPush({ endpoint: sub.endpoint, keys: sub.keys }, payload, {
          TTL: kind === 'ready' ? 60 * 60 * 12 : 60 * 10,
        });
        run.sent++;
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) dead.push(sub.id);
        else {
          run.failed++;
          console.error(`[loyalty-reminders] ${kind} push failed:`, status ?? err);
        }
      }
    })
  );

  if (dead.length > 0) {
    await db.from('loyalty_push_subscriptions').delete().in('id', dead);
    run.removed = dead.length;
  }
  return run;
}

/**
 * Send one test notification to every phone that has reminders on for a
 * card. Staff use it at the counter to check a customer's phone; it changes
 * nothing on the card and does not count as that day's reminder.
 */
export function sendTestReminder(db: SupabaseClient, customerId: string): Promise<TestRun> {
  return pushToCard(db, customerId, 'test');
}

/** Tell the customer's phone that their medicines are packed and ready. */
export function sendOrderReady(db: SupabaseClient, customerId: string): Promise<TestRun> {
  return pushToCard(db, customerId, 'ready');
}

/** Read every row of a filtered query, past PostgREST's 1,000-row page. */
async function allRows<T>(
  page: (from: number, to: number) => PromiseLike<{ data: unknown; error: unknown }>
): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await page(from, from + 999);
    if (error) throw new Error(String((error as { message?: string }).message ?? error));
    const rows = (data as T[] | null) ?? [];
    out.push(...rows);
    if (rows.length < 1000) return out;
  }
}

export async function sendDailyReminders(
  db: SupabaseClient,
  now: Date = new Date(),
  opts: { dryRun?: boolean } = {}
): Promise<ReminderRun> {
  const run: ReminderRun = {
    members: 0,
    due: { own_day: 0, day11: 0, streak: 0 },
    sent: 0,
    failed: 0,
    removed: 0,
  };
  const month = shopMonth(now);

  const subs = await allRows<StoredSub>((from, to) =>
    db
      .from('loyalty_push_subscriptions')
      .select('id, customer_id, endpoint, keys, locale')
      .order('id')
      .range(from, to)
  );
  const ids = [...new Set(subs.map((s) => s.customer_id))];
  run.members = ids.length;
  if (ids.length === 0) return run;

  // Each of those members: their card, and their most recent visit.
  const members = new Map<string, ReminderInput & { card_token: string; name: string }>();
  for (let i = 0; i < ids.length; i += 200) {
    const chunk = ids.slice(i, i + 200);
    const { data, error } = await db
      .from('loyalty_customers')
      .select('id, name, card_token, created_at')
      .in('id', chunk);
    if (error) throw new Error(error.message);
    for (const c of (data as { id: string; name: string; card_token: string; created_at: string }[] | null) ?? []) {
      members.set(c.id, { card_token: c.card_token, name: c.name ?? '', joined_at: c.created_at, latest: null });
    }

    const visits = await allRows<{
      customer_id: string;
      visit_month: string;
      cycle_position: number;
      recorded_at: string;
    }>((from, to) =>
      db
        .from('loyalty_visits')
        .select('customer_id, visit_month, cycle_position, recorded_at')
        .in('customer_id', chunk)
        .order('visit_month', { ascending: false })
        .order('customer_id')
        .range(from, to)
    );
    for (const v of visits) {
      const m = members.get(v.customer_id);
      if (m && (!m.latest || v.visit_month > m.latest.visit_month)) m.latest = v;
    }
  }

  const plans = new Map<string, ReminderPlan>();
  for (const [id, m] of members) {
    const plan = reminderFor(m, now);
    if (plan) {
      plans.set(id, plan);
      run.due[plan.kind]++;
    }
  }
  if (plans.size === 0 || opts.dryRun) return run;

  if (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) {
    run.note = 'VAPID keys are not set, so nothing was sent.';
    return run;
  }
  setVapidDetails(
    process.env.VAPID_SUBJECT || 'mailto:usalapati@yahoo.com',
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );

  const dead: string[] = [];
  const targets = subs.filter((s) => plans.has(s.customer_id));

  // A phone holding several family cards: say whose reminder it is.
  const cardsOnPhone = new Map<string, Set<string>>();
  for (const s of subs) {
    if (!cardsOnPhone.has(s.endpoint)) cardsOnPhone.set(s.endpoint, new Set());
    cardsOnPhone.get(s.endpoint)!.add(s.customer_id);
  }

  // Small batches: a few hundred members is the realistic ceiling, and this
  // keeps one slow push service from holding every other send open.
  for (let i = 0; i < targets.length; i += 25) {
    await Promise.all(
      targets.slice(i, i + 25).map(async (sub) => {
        const plan = plans.get(sub.customer_id)!;
        const member = members.get(sub.customer_id)!;
        const locale: CardLocale = sub.locale === 'te' ? 'te' : 'en';
        const payload = JSON.stringify(
          reminderPayload({
            plan,
            month,
            locale,
            name: member.name,
            cardToken: member.card_token,
            customerId: sub.customer_id,
            shared: (cardsOnPhone.get(sub.endpoint)?.size ?? 1) > 1,
          })
        );
        try {
          await sendPush({ endpoint: sub.endpoint, keys: sub.keys }, payload, { TTL: 60 * 60 * 12 });
          run.sent++;
        } catch (err) {
          const status = (err as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410) dead.push(sub.id);
          else {
            run.failed++;
            console.error('[loyalty-reminders] push failed:', status ?? err);
          }
        }
      })
    );
  }

  if (dead.length > 0) {
    await db.from('loyalty_push_subscriptions').delete().in('id', dead);
    run.removed = dead.length;
  }
  return run;
}
