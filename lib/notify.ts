/**
 * Email notifications for new bookings, enquiries and messages.
 *
 * SERVER ONLY. This module reads RESEND_API_KEY and must never be imported
 * from a client component.
 *
 * Every function here is best-effort: if the shop hasn't configured Resend
 * yet, or Resend is down, we log and return. A customer's booking must never
 * fail because an email didn't go out — the row is already in the database
 * and visible in /admin either way.
 */

import { Resend } from 'resend';
// web-push ships as ESM ("type": "module") with named exports and NO default
// export, so `import webpush from 'web-push'` type-checks under esModuleInterop
// but fails to bind at build time. Import the two functions by name.
// `sendNotification` is aliased because this module exports its own.
import {
  setVapidDetails,
  sendNotification as sendPushNotification,
} from 'web-push';
import { createAdminClient } from '@/lib/supabase/admin';
import { SHOP_NAME } from '@/lib/constants';

const FROM = `${SHOP_NAME} <bookings@pharmagenerichouse.com>`;
const ADMIN_URL = 'https://www.pharmagenerichouse.com/admin';

// Brand accents, inlined as hex — email clients have no Tailwind.
const PLUM = '#6B2C5F';
const TEAL = '#2A9B8E';
const INK = '#1F1A1F';
const INK_MUTED = '#6B6470';
const LINE = '#EDE6DC';
const CREAM = '#FBF7F2';

export interface AppointmentPayload {
  patient_name: string;
  patient_phone: string;
  patient_age?: number | null;
  doctor_name: string;
  preferred_date: string;
  preferred_time: string;
  notes?: string | null;
}

export interface TestBookingPayload {
  patient_name: string;
  patient_phone: string;
  patient_address?: string | null;
  test_name: string;
  preferred_date: string;
  collection_type: 'shop' | 'home';
  notes?: string | null;
}

export interface EnquiryPayload {
  customer_name: string;
  customer_phone: string;
  items: { product_name: string; quantity: number }[];
  notes?: string | null;
}

export interface ContactPayload {
  name: string;
  phone: string;
  email?: string | null;
  message: string;
}

export interface CallbackPayload {
  /** Ten bare digits, as stored. */
  phone: string;
  source: string;
}

export interface RefillPayload {
  name: string;
  /** Ten bare digits, as stored. */
  phone: string;
  /** YYYY-MM-DD: the day the medicines finish. */
  finish_on: string;
  /** YYYY-MM-DD: the day the shop should call. */
  remind_on: string;
  /** 'en' or 'te': the language the form was filled in. */
  lang: string;
}

/** "2027-01-20" → "20 Jan 2027", without going through a time zone. */
function shortDate(iso: string): string {
  const [y, m, d] = String(iso ?? '').split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return y && m && d ? `${d} ${months[m - 1]} ${y}` : String(iso ?? '');
}

export type NotificationInput =
  | { kind: 'appointment'; payload: AppointmentPayload }
  | { kind: 'test_booking'; payload: TestBookingPayload }
  | { kind: 'enquiry'; payload: EnquiryPayload }
  | { kind: 'contact'; payload: ContactPayload }
  | { kind: 'callback'; payload: CallbackPayload }
  | { kind: 'refill'; payload: RefillPayload };

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

/** Escape user-supplied text before it goes into the HTML body. */
function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * wa.me needs a bare country-code + number. Customers type all of
 * "9885067198", "+91 98850 67198" and "09885067198", so reduce to the last
 * ten digits and prefix 91.
 */
function waNumber(phone: string): string {
  const digits = String(phone ?? '').replace(/\D/g, '');
  return `91${digits.slice(-10)}`;
}

/** Timestamp in the shop's own timezone, never the server's. */
function istNow(): string {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date());
}

function time12(time: string): string {
  const [hStr, mStr] = String(time ?? '').split(':');
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return time;
  const period = h >= 12 ? 'PM' : 'AM';
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${m.toString().padStart(2, '0')} ${period}`;
}

type Row = [label: string, value: string | null | undefined];

/** Table of fields. Rows with no value are dropped rather than left blank. */
function fieldTable(rows: Row[]): string {
  const cells = rows
    .filter(([, v]) => v != null && String(v).trim() !== '')
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding:10px 16px;border-bottom:1px solid ${LINE};color:${INK_MUTED};font-size:13px;white-space:nowrap;vertical-align:top;">${esc(label)}</td>
          <td style="padding:10px 16px;border-bottom:1px solid ${LINE};color:${INK};font-size:15px;vertical-align:top;">${esc(value)}</td>
        </tr>`
    )
    .join('');
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;background:#ffffff;border:1px solid ${LINE};border-radius:8px;overflow:hidden;">${cells}</table>`;
}

function itemList(items: { product_name: string; quantity: number }[]): string {
  return items
    .map((i) => `${i.product_name} — qty ${i.quantity}`)
    .join('\n');
}

/** Shell: heading, the caller's table, then the two action links. */
function wrap({
  heading,
  name,
  phone,
  body,
  showCall = false,
}: {
  heading: string;
  name: string;
  phone: string;
  body: string;
  /** Adds a tel: button ahead of WhatsApp — for a request to be phoned back. */
  showCall?: boolean;
}): string {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:${CREAM};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
    <div style="max-width:560px;margin:0 auto;">
      <p style="margin:0 0 4px;font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:${TEAL};font-weight:600;">${esc(SHOP_NAME)}</p>
      <h1 style="margin:0 0 4px;font-size:20px;line-height:1.3;color:${PLUM};font-weight:600;">${esc(heading)}</h1>
      <p style="margin:0 0 20px;font-size:13px;color:${INK_MUTED};">${esc(istNow())} IST</p>

      ${body}

      <div style="margin-top:24px;">
        ${
          showCall
            ? `<a href="tel:+${waNumber(phone)}" style="display:inline-block;padding:11px 20px;margin:0 8px 8px 0;background:${PLUM};color:#ffffff;font-size:14px;font-weight:500;text-decoration:none;border-radius:6px;">Call ${esc(name)}</a>`
            : ''
        }
        <a href="https://wa.me/${waNumber(phone)}" style="display:inline-block;padding:11px 20px;margin:0 8px 8px 0;background:${TEAL};color:#ffffff;font-size:14px;font-weight:500;text-decoration:none;border-radius:6px;">WhatsApp ${esc(name)}</a>
        <a href="${ADMIN_URL}" style="display:inline-block;padding:11px 20px;margin:0 8px 8px 0;background:#ffffff;color:${PLUM};font-size:14px;font-weight:500;text-decoration:none;border:1px solid ${PLUM};border-radius:6px;">Open admin</a>
      </div>
    </div>
  </body>
</html>`;
}

/* ------------------------------------------------------------------ */
/* Message building                                                    */
/* ------------------------------------------------------------------ */

/**
 * Exported so the subject line can be asserted in tests and logged without
 * actually sending anything.
 */
export function buildNotification(input: NotificationInput): {
  subject: string;
  html: string;
} {
  switch (input.kind) {
    case 'appointment': {
      const p = input.payload;
      return {
        subject: `New appointment — ${p.patient_name} with ${p.doctor_name}`,
        html: wrap({
          heading: 'New appointment request',
          name: p.patient_name,
          phone: p.patient_phone,
          body: fieldTable([
            ['Patient', p.patient_name],
            ['Phone', p.patient_phone],
            ['Age', p.patient_age != null ? String(p.patient_age) : null],
            ['Doctor', p.doctor_name],
            ['Date', p.preferred_date],
            ['Time', time12(p.preferred_time)],
            ['Notes', p.notes],
          ]),
        }),
      };
    }
    case 'test_booking': {
      const p = input.payload;
      return {
        subject: `New test booking — ${p.patient_name} · ${p.test_name} · ${p.collection_type}`,
        html: wrap({
          heading: 'New test booking',
          name: p.patient_name,
          phone: p.patient_phone,
          body: fieldTable([
            ['Patient', p.patient_name],
            ['Phone', p.patient_phone],
            ['Test', p.test_name],
            ['Date', p.preferred_date],
            ['Collection', p.collection_type === 'home' ? 'Home collection' : 'At the shop'],
            ['Address', p.patient_address],
            ['Notes', p.notes],
          ]),
        }),
      };
    }
    case 'enquiry': {
      const p = input.payload;
      return {
        subject: `New product enquiry — ${p.customer_name} (${p.items.length} items)`,
        html: wrap({
          heading: 'New product enquiry',
          name: p.customer_name,
          phone: p.customer_phone,
          body: fieldTable([
            ['Customer', p.customer_name],
            ['Phone', p.customer_phone],
            ['Items', itemList(p.items)],
            ['Notes', p.notes],
          ]),
        }),
      };
    }
    case 'callback': {
      const p = input.payload;
      const display = `+91 ${p.phone}`;
      return {
        subject: `New callback request — ${display}`,
        html: wrap({
          heading: 'New callback request',
          name: display,
          phone: p.phone,
          showCall: true,
          body: fieldTable([
            ['Phone', display],
            ['From', p.source === 'slidein' ? 'Slide-in prompt' : 'Callback band'],
          ]),
        }),
      };
    }
    case 'refill': {
      const p = input.payload;
      const display = `+91 ${p.phone}`;
      return {
        subject: `Refill reminder — ${p.name}, call on ${shortDate(p.remind_on)}`,
        html: wrap({
          heading: 'New refill reminder',
          name: p.name,
          phone: p.phone,
          showCall: true,
          body: fieldTable([
            ['Name', p.name],
            ['Phone', display],
            ['Medicines finish on', shortDate(p.finish_on)],
            ['Call on', shortDate(p.remind_on)],
            ['Language', p.lang === 'te' ? 'Telugu' : 'English'],
          ]),
        }),
      };
    }
        case 'contact': {
      const p = input.payload;
      return {
        subject: `New message — ${p.name}`,
        html: wrap({
          heading: 'New contact message',
          name: p.name,
          phone: p.phone,
          body: fieldTable([
            ['Name', p.name],
            ['Phone', p.phone],
            ['Email', p.email],
            ['Message', p.message],
          ]),
        }),
      };
    }
  }
}

/* ------------------------------------------------------------------ */
/* Send                                                                */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* Telegram and push message bodies                                    */
/* ------------------------------------------------------------------ */

/** "+919885067198" — plain text, so Telegram turns it into a tap-to-call link. */
function telPlain(phone: string): string {
  return `+${waNumber(phone)}`;
}

/**
 * One short bilingual message per kind.
 *
 * Telugu first, English after a middot: the people carrying this phone read
 * Telugu, and the English half keeps it unambiguous at a glance. Kept under a
 * dozen lines so the whole thing fits in a notification preview.
 */
export function buildTelegramMessage(input: NotificationInput): string {
  switch (input.kind) {
    case 'appointment': {
      const p = input.payload;
      return [
        '🩺 <b>కొత్త అపాయింట్‌మెంట్ · New appointment</b>',
        `పేరు / Name: ${tgEsc(p.patient_name)}`,
        `ఫోన్: ${telPlain(p.patient_phone)}`,
        `డాక్టర్: ${tgEsc(p.doctor_name)} · ${tgEsc(p.preferred_date)} ${tgEsc(time12(p.preferred_time))}`,
        p.patient_age != null ? `వయస్సు / Age: ${tgEsc(p.patient_age)}` : '',
        p.notes ? `గమనిక / Notes: ${tgEsc(p.notes)}` : '',
      ]
        .filter(Boolean)
        .join('\n');
    }
    case 'test_booking': {
      const p = input.payload;
      const where = p.collection_type === 'home' ? 'ఇంటి వద్ద · Home' : 'షాప్‌లో · Shop';
      return [
        '🧪 <b>కొత్త టెస్ట్ బుకింగ్ · New test booking</b>',
        `పేరు / Name: ${tgEsc(p.patient_name)}`,
        `ఫోన్: ${telPlain(p.patient_phone)}`,
        `టెస్ట్: ${tgEsc(p.test_name)}`,
        `తేదీ / Date: ${tgEsc(p.preferred_date)} · ${where}`,
        p.patient_address ? `చిరునామా / Address: ${tgEsc(p.patient_address)}` : '',
      ]
        .filter(Boolean)
        .join('\n');
    }
    case 'enquiry': {
      const p = input.payload;
      const shown = p.items.slice(0, 5);
      const rest = p.items.length - shown.length;
      return [
        '🛒 <b>కొత్త ఎంక్వైరీ · New product enquiry</b>',
        `పేరు / Name: ${tgEsc(p.customer_name)}`,
        `ఫోన్: ${telPlain(p.customer_phone)}`,
        `వస్తువులు / Items: ${p.items.length}`,
        ...shown.map((i) => `• ${tgEsc(i.product_name)} × ${i.quantity}`),
        rest > 0 ? `… +${rest} more` : '',
      ]
        .filter(Boolean)
        .join('\n');
    }
    case 'contact': {
      const p = input.payload;
      return [
        '💬 <b>కొత్త సందేశం · New message</b>',
        `పేరు / Name: ${tgEsc(p.name)}`,
        `ఫోన్: ${telPlain(p.phone)}`,
        p.email ? `ఇమెయిల్: ${tgEsc(p.email)}` : '',
        `సందేశం / Message: ${tgEsc(p.message.slice(0, 400))}`,
      ]
        .filter(Boolean)
        .join('\n');
    }
    case 'callback': {
      const p = input.payload;
      const from = p.source === 'slidein' ? 'స్లైడ్-ఇన్ · Slide-in' : 'బ్యాండ్ · Band';
      return [
        '📞 <b>కాల్‌బ్యాక్ అభ్యర్థన · Callback request</b>',
        `ఫోన్: +91${tgEsc(p.phone)}`,
        `ఎక్కడ నుంచి / From: ${from}`,
        'వెంటనే కాల్ చేయండి · Please call back.',
      ].join('\n');
    }
    case 'refill': {
      const p = input.payload;
      return [
        '💊 <b>రీఫిల్ రిమైండర్ · Refill reminder</b>',
        `పేరు / Name: ${tgEsc(p.name)}`,
        `ఫోన్: +91${tgEsc(p.phone)}`,
        `మందులు అయిపోయే తేదీ / Finish: ${tgEsc(shortDate(p.finish_on))}`,
        `కాల్ చేయాల్సిన రోజు / Call on: ${tgEsc(shortDate(p.remind_on))}`,
        `భాష / Language: ${p.lang === 'te' ? 'తెలుగు · Telugu' : 'English'}`,
      ].join('\n');
    }
  }
}

/** Notification title and body for a phone's lock screen. */
export function buildPushMessage(input: NotificationInput): {
  title: string;
  body: string;
} {
  switch (input.kind) {
    case 'appointment': {
      const p = input.payload;
      return {
        title: `New appointment — ${p.patient_name}`,
        body: `${p.doctor_name} · ${p.preferred_date} ${time12(p.preferred_time)} · ${telPlain(p.patient_phone)}`,
      };
    }
    case 'test_booking': {
      const p = input.payload;
      return {
        title: `New test booking — ${p.patient_name}`,
        body: `${p.test_name} · ${p.collection_type === 'home' ? 'Home' : 'Shop'} · ${p.preferred_date} · ${telPlain(p.patient_phone)}`,
      };
    }
    case 'enquiry': {
      const p = input.payload;
      return {
        title: `New enquiry — ${p.customer_name} (${p.items.length} items)`,
        body: `${telPlain(p.customer_phone)} · ${p.items.slice(0, 3).map((i) => i.product_name).join(', ')}`,
      };
    }
    case 'contact': {
      const p = input.payload;
      return {
        title: `New message — ${p.name}`,
        body: `${telPlain(p.phone)} · ${p.message.slice(0, 120)}`,
      };
    }
    case 'callback': {
      const p = input.payload;
      return {
        title: `Callback request — +91${p.phone}`,
        body: `From the ${p.source === 'slidein' ? 'slide-in prompt' : 'callback band'}. Please call back.`,
      };
    }
    case 'refill': {
      const p = input.payload;
      return {
        title: `Refill reminder — ${p.name}`,
        body: `+91${p.phone} · finishes ${shortDate(p.finish_on)} · call on ${shortDate(p.remind_on)}`,
      };
    }
  }
}

/* ------------------------------------------------------------------ */
/* Channels                                                            */
/* ------------------------------------------------------------------ */

/** What one channel did, for the admin's "Send test alert" button. */
export interface ChannelResult {
  channel: 'email' | 'telegram' | 'push';
  ok: boolean;
  /** Human-readable: "sent to 2 chats", "not configured", an error. */
  detail: string;
}

/* ---------------------------- email ---------------------------- */

export async function sendEmail(subject: string, html: string): Promise<ChannelResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.NOTIFY_EMAIL;

  if (!apiKey || !to) {
    console.warn(
      `[notify] RESEND_API_KEY or NOTIFY_EMAIL not set — skipping email. Subject would have been: "${subject}"`
    );
    return { channel: 'email', ok: false, detail: 'Not configured (RESEND_API_KEY / NOTIFY_EMAIL)' };
  }

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({ from: FROM, to, subject, html });
    if (error) {
      console.error('[notify] Resend rejected the message:', error);
      return { channel: 'email', ok: false, detail: String((error as { message?: string }).message ?? error) };
    }
    return { channel: 'email', ok: true, detail: `Sent to ${to}` };
  } catch (err) {
    console.error('[notify] Failed to send notification email:', err);
    return { channel: 'email', ok: false, detail: String(err) };
  }
}

/* --------------------------- telegram --------------------------- */

/**
 * Chats the bot may message.
 *
 * Read with the service-role client rather than the cookie-based one: this
 * runs from server actions AND from the cron digest, where there is no
 * request to carry cookies.
 */
export async function getTelegramChatIds(): Promise<string[]> {
  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from('settings')
      .select('value')
      .eq('key', 'telegram_chat_ids')
      .maybeSingle();
    const raw = (data as { value?: unknown } | null)?.value;
    const unwrapped =
      raw && typeof raw === 'object' && 'value' in (raw as Record<string, unknown>)
        ? (raw as Record<string, unknown>).value
        : raw;
    if (!Array.isArray(unwrapped)) return [];
    return unwrapped
      .map((entry) =>
        typeof entry === 'string'
          ? entry
          : String((entry as { id?: unknown })?.id ?? '')
      )
      .filter((id) => id !== '');
  } catch {
    return [];
  }
}

/** Telegram's HTML parse mode only allows a short tag list; escape the rest. */
function tgEsc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export async function sendTelegram(text: string): Promise<ChannelResult> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    console.warn('[notify] TELEGRAM_BOT_TOKEN not set — skipping Telegram.');
    return { channel: 'telegram', ok: false, detail: 'Not configured (TELEGRAM_BOT_TOKEN)' };
  }

  const chatIds = await getTelegramChatIds();
  if (chatIds.length === 0) {
    console.warn('[notify] No Telegram chats saved yet — skipping Telegram.');
    return { channel: 'telegram', ok: false, detail: 'No devices added yet' };
  }

  // One request per chat, all at once; one bad chat id must not silence the
  // others (a chat that blocked the bot returns 403 forever).
  const results = await Promise.all(
    chatIds.map(async (chat_id) => {
      try {
        const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id,
            text,
            parse_mode: 'HTML',
            disable_web_page_preview: true,
          }),
        });
        if (!res.ok) {
          console.error(`[notify] Telegram rejected chat ${chat_id}: ${res.status}`);
          return false;
        }
        return true;
      } catch (err) {
        console.error(`[notify] Telegram request failed for chat ${chat_id}:`, err);
        return false;
      }
    })
  );

  const sent = results.filter(Boolean).length;
  return {
    channel: 'telegram',
    ok: sent > 0,
    detail:
      sent === chatIds.length
        ? `Sent to ${sent} chat${sent === 1 ? '' : 's'}`
        : `Sent to ${sent} of ${chatIds.length} chats`,
  };
}

/* --------------------------- web push --------------------------- */

interface StoredSubscription {
  id: string;
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

function vapidConfigured(): boolean {
  return !!(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

export async function sendWebPush(
  title: string,
  body: string
): Promise<ChannelResult> {
  if (!vapidConfigured()) {
    console.warn('[notify] VAPID keys not set — skipping web push.');
    return { channel: 'push', ok: false, detail: 'Not configured (VAPID keys)' };
  }

  let admin;
  let subs: StoredSubscription[] = [];
  try {
    admin = createAdminClient();
    const { data } = await admin.from('push_subscriptions').select('id, endpoint, keys');
    subs = (data as StoredSubscription[] | null) ?? [];
  } catch (err) {
    console.error('[notify] Could not read push subscriptions:', err);
    return { channel: 'push', ok: false, detail: 'Could not read subscriptions' };
  }

  if (subs.length === 0) {
    console.warn('[notify] No push subscriptions saved yet — skipping web push.');
    return { channel: 'push', ok: false, detail: 'No devices enabled yet' };
  }

  setVapidDetails(
    process.env.VAPID_SUBJECT || 'mailto:usalapati@yahoo.com',
    process.env.VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!
  );

  const payload = JSON.stringify({ title, body, url: '/admin' });
  const dead: string[] = [];

  const results = await Promise.all(
    subs.map(async (sub) => {
      try {
        await sendPushNotification(
          { endpoint: sub.endpoint, keys: sub.keys },
          payload
        );
        return true;
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode;
        // 404/410 mean the browser threw the subscription away — so should we,
        // or every future send retries a dead endpoint forever.
        if (status === 404 || status === 410) dead.push(sub.id);
        else console.error('[notify] Web push failed:', err);
        return false;
      }
    })
  );

  if (dead.length > 0) {
    try {
      await admin.from('push_subscriptions').delete().in('id', dead);
      console.warn(`[notify] Removed ${dead.length} expired push subscription(s).`);
    } catch (err) {
      console.error('[notify] Could not prune expired push subscriptions:', err);
    }
  }

  const sent = results.filter(Boolean).length;
  return {
    channel: 'push',
    ok: sent > 0,
    detail:
      sent === subs.length
        ? `Sent to ${sent} device${sent === 1 ? '' : 's'}`
        : `Sent to ${sent} of ${subs.length} devices${dead.length ? `, removed ${dead.length} expired` : ''}`,
  };
}

/* ------------------------------------------------------------------ */
/* Fan-out                                                             */
/* ------------------------------------------------------------------ */

/** Which kinds raise an instant alert. Missing setting → all of them. */
const ALL_KINDS: NotificationInput['kind'][] = [
  'callback',
  'appointment',
  'test_booking',
  'enquiry',
  'contact',
];

async function instantEvents(): Promise<string[]> {
  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from('settings')
      .select('value')
      .eq('key', 'notify_instant_events')
      .maybeSingle();
    const raw = (data as { value?: unknown } | null)?.value;
    const unwrapped =
      raw && typeof raw === 'object' && 'value' in (raw as Record<string, unknown>)
        ? (raw as Record<string, unknown>).value
        : raw;
    return Array.isArray(unwrapped) && unwrapped.length > 0
      ? unwrapped.map(String)
      : ALL_KINDS;
  } catch {
    // Migration 0021 not run yet, or the database is unreachable: alert on
    // everything rather than silently going quiet.
    return ALL_KINDS;
  }
}

/**
 * Tell the shop about a new submission, on every configured channel.
 *
 * Never throws, and never lets one channel hold up another: email, Telegram
 * and push all go out together and each swallows its own failure. A channel
 * with nothing configured logs one warning and is skipped.
 */
export async function sendNotification(input: NotificationInput): Promise<ChannelResult[]> {
  const { subject, html } = buildNotification(input);
  const telegramText = buildTelegramMessage(input);
  const { title, body } = buildPushMessage(input);

  // Refill reminders have no switch in the admin panel's alert settings yet,
  // so a saved list of switched-on events can never contain them. They are
  // always sent rather than always skipped.
  const enabled = await instantEvents();
  if (input.kind !== 'refill' && !enabled.includes(input.kind)) {
    console.warn(`[notify] "${input.kind}" is switched off in notify_instant_events — skipping.`);
    return [];
  }

  return Promise.all([
    sendEmail(subject, html),
    sendTelegram(telegramText),
    sendWebPush(title, body),
  ]);
}
