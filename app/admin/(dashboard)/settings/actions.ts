'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  sendEmail,
  sendTelegram,
  sendWebPush,
  type ChannelResult,
} from '@/lib/notify';

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}

/** One saved Telegram recipient. */
export interface TelegramRecipient {
  id: string;
  label: string;
}

/** A chat that has messaged the bot but isn't saved yet. */
export interface DetectedChat {
  id: string;
  name: string;
}

/**
 * Authenticate before touching the service-role client, which bypasses RLS.
 * Middleware guards the /admin pages, but a server action is its own entry
 * point and has to check for itself.
 */
async function requireAdmin(): Promise<string | null> {
  const supabase = createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return 'You must be signed in as an admin.';
  return null;
}

/* ------------------------------------------------------------------ */
/* Telegram recipients                                                 */
/* ------------------------------------------------------------------ */

/** Stored as [{ id, label }]; tolerant of a bare ["123"] written by hand. */
async function readRecipients(): Promise<TelegramRecipient[]> {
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
    .map((entry) => {
      if (typeof entry === 'string') return { id: entry, label: entry };
      const e = entry as { id?: unknown; label?: unknown };
      return { id: String(e?.id ?? ''), label: String(e?.label ?? e?.id ?? '') };
    })
    .filter((r) => r.id !== '');
}

async function writeRecipients(list: TelegramRecipient[]): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin
    .from('settings')
    .upsert(
      { key: 'telegram_chat_ids', value: list, updated_at: new Date().toISOString() },
      { onConflict: 'key' }
    );
  if (error) throw new Error(error.message);
}

export async function listTelegramRecipients(): Promise<ActionResult<TelegramRecipient[]>> {
  const authError = await requireAdmin();
  if (authError) return { ok: false, error: authError };
  try {
    return { ok: true, data: await readRecipients() };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

/**
 * Ask Telegram who has messaged the bot, and return the chats not yet saved.
 *
 * getUpdates only keeps roughly the last 24 hours, which is exactly the flow
 * we want: press Start on the phone, then press Detect here.
 */
export async function detectTelegramChats(): Promise<ActionResult<DetectedChat[]>> {
  const authError = await requireAdmin();
  if (authError) return { ok: false, error: authError };

  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return { ok: false, error: 'TELEGRAM_BOT_TOKEN is not set on the server.' };

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/getUpdates`, {
      cache: 'no-store',
    });
    if (!res.ok) {
      return { ok: false, error: `Telegram returned ${res.status}. Check the bot token.` };
    }
    const json = (await res.json()) as {
      ok?: boolean;
      result?: { message?: { chat?: { id?: number; first_name?: string; title?: string } } }[];
    };
    if (!json.ok) return { ok: false, error: 'Telegram rejected the request.' };

    const saved = new Set((await readRecipients()).map((r) => r.id));
    const seen = new Map<string, string>();
    for (const update of json.result ?? []) {
      const chat = update.message?.chat;
      if (!chat?.id) continue;
      const id = String(chat.id);
      if (saved.has(id)) continue;
      seen.set(id, chat.first_name || chat.title || `Chat ${id}`);
    }
    return { ok: true, data: [...seen].map(([id, name]) => ({ id, name })) };
  } catch (err) {
    return { ok: false, error: `Could not reach Telegram: ${String(err)}` };
  }
}

export async function addTelegramRecipient(
  id: string,
  label: string
): Promise<ActionResult> {
  const authError = await requireAdmin();
  if (authError) return { ok: false, error: authError };
  const chatId = id.trim();
  if (!chatId) return { ok: false, error: 'Missing chat id.' };

  try {
    const current = await readRecipients();
    if (current.some((r) => r.id === chatId)) return { ok: true };
    await writeRecipients([...current, { id: chatId, label: label.trim() || chatId }]);
    revalidatePath('/admin/settings');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

export async function removeTelegramRecipient(id: string): Promise<ActionResult> {
  const authError = await requireAdmin();
  if (authError) return { ok: false, error: authError };
  try {
    await writeRecipients((await readRecipients()).filter((r) => r.id !== id));
    revalidatePath('/admin/settings');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

/* ------------------------------------------------------------------ */
/* Push devices                                                        */
/* ------------------------------------------------------------------ */

export interface PushDevice {
  id: string;
  label: string | null;
  created_at: string;
}

export async function listPushDevices(): Promise<ActionResult<PushDevice[]>> {
  const authError = await requireAdmin();
  if (authError) return { ok: false, error: authError };
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from('push_subscriptions')
      .select('id, label, created_at')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return { ok: true, data: (data as PushDevice[] | null) ?? [] };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

/**
 * Save (or re-label) this phone's push subscription.
 *
 * `endpoint` is unique, so a phone that enables alerts twice updates its label
 * instead of creating a second row that would double every notification.
 */
export async function savePushSubscription(
  endpoint: string,
  keys: { p256dh: string; auth: string },
  label: string
): Promise<ActionResult> {
  const authError = await requireAdmin();
  if (authError) return { ok: false, error: authError };
  if (!endpoint || !keys?.p256dh || !keys?.auth) {
    return { ok: false, error: 'That subscription is missing its keys.' };
  }
  try {
    const admin = createAdminClient();
    const { error } = await admin
      .from('push_subscriptions')
      .upsert({ endpoint, keys, label: label.trim() || null }, { onConflict: 'endpoint' });
    if (error) throw new Error(error.message);
    revalidatePath('/admin/settings');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

export async function removePushDevice(id: string): Promise<ActionResult> {
  const authError = await requireAdmin();
  if (authError) return { ok: false, error: authError };
  try {
    const admin = createAdminClient();
    const { error } = await admin.from('push_subscriptions').delete().eq('id', id);
    if (error) throw new Error(error.message);
    revalidatePath('/admin/settings');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

/* ------------------------------------------------------------------ */
/* Test alert                                                          */
/* ------------------------------------------------------------------ */

/**
 * Fire one harmless message down every channel and report what each did.
 *
 * Channels run together and each swallows its own failure, so an unconfigured
 * Telegram bot still lets the email and push results come back.
 */
export async function sendTestAlert(): Promise<ActionResult<ChannelResult[]>> {
  const authError = await requireAdmin();
  if (authError) return { ok: false, error: authError };

  const stamp = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date());

  const text = [
    '🔔 <b>పరీక్ష సందేశం · Test alert</b>',
    'అంతా సరిగ్గా పని చేస్తోంది · Alerts are working.',
    `${stamp} IST`,
  ].join('\n');

  const html = `<p style="font-family:sans-serif">Test alert from The Pharma Generic House admin.<br>Alerts are working.<br>${stamp} IST</p>`;

  const results = await Promise.all([
    sendEmail('Test alert — The Pharma Generic House', html),
    sendTelegram(text),
    sendWebPush('Test alert', `Alerts are working · ${stamp} IST`),
  ]);

  return { ok: true, data: results };
}

/** Whether the bot token exists, without ever exposing it to the browser. */
export async function telegramConfigured(): Promise<boolean> {
  return !!process.env.TELEGRAM_BOT_TOKEN;
}
