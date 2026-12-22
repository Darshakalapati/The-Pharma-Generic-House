'use client';

import * as React from 'react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { Bell, Send, Smartphone, Trash2, RefreshCw, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import {
  detectTelegramChats,
  addTelegramRecipient,
  removeTelegramRecipient,
  savePushSubscription,
  removePushDevice,
  sendTestAlert,
  type DetectedChat,
  type PushDevice,
  type TelegramRecipient,
} from '@/app/admin/(dashboard)/settings/actions';
import type { ChannelResult } from '@/lib/notify';

/**
 * VAPID keys are base64url; the browser wants raw bytes.
 *
 * Backed by an explicit ArrayBuffer so the result types as
 * `Uint8Array<ArrayBuffer>` — `applicationServerKey` wants a BufferSource, and
 * the default `ArrayBufferLike` could in principle be a SharedArrayBuffer.
 */
function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const normalized = (base64 + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(normalized);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function istDate(iso: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso));
}

export function NotificationChannels({
  telegramConfigured,
  initialRecipients,
  initialDevices,
}: {
  telegramConfigured: boolean;
  initialRecipients: TelegramRecipient[];
  initialDevices: PushDevice[];
}) {
  const router = useRouter();

  const [recipients, setRecipients] = React.useState(initialRecipients);
  const [detected, setDetected] = React.useState<DetectedChat[]>([]);
  const [labels, setLabels] = React.useState<Record<string, string>>({});
  const [detecting, setDetecting] = React.useState(false);

  const [devices, setDevices] = React.useState(initialDevices);
  const [enabling, setEnabling] = React.useState(false);
  const [pushHint, setPushHint] = React.useState<string | null>(null);

  const [testing, setTesting] = React.useState(false);
  const [testResults, setTestResults] = React.useState<ChannelResult[] | null>(null);

  /* ----------------------------- telegram ----------------------------- */

  const detect = async () => {
    setDetecting(true);
    setDetected([]);
    try {
      const res = await detectTelegramChats();
      if (!res.ok) {
        toast.error(res.error ?? 'Could not check for new devices.');
        return;
      }
      const found = res.data ?? [];
      setDetected(found);
      setLabels(Object.fromEntries(found.map((c) => [c.id, c.name])));
      toast.success(
        found.length === 0
          ? 'No new chats. Press Start in the bot, then tap Detect again.'
          : `Found ${found.length} new chat${found.length === 1 ? '' : 's'}.`
      );
    } finally {
      setDetecting(false);
    }
  };

  const addChat = async (chat: DetectedChat) => {
    const label = labels[chat.id] ?? chat.name;
    const res = await addTelegramRecipient(chat.id, label);
    if (!res.ok) {
      toast.error(res.error ?? 'Could not add that chat.');
      return;
    }
    setRecipients((prev) => [...prev, { id: chat.id, label }]);
    setDetected((prev) => prev.filter((c) => c.id !== chat.id));
    toast.success(`${label} will now get alerts.`);
    router.refresh();
  };

  const removeChat = async (id: string) => {
    const res = await removeTelegramRecipient(id);
    if (!res.ok) {
      toast.error(res.error ?? 'Could not remove that chat.');
      return;
    }
    setRecipients((prev) => prev.filter((r) => r.id !== id));
    toast.success('Removed.');
    router.refresh();
  };

  /* ------------------------------- push ------------------------------- */

  const enablePush = async () => {
    setPushHint(null);
    const vapid = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

    if (!vapid) {
      setPushHint('Add VAPID keys to the server first — run node scripts/generate-vapid.mjs.');
      return;
    }
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      setPushHint(
        'This browser cannot receive push alerts. Use Chrome, and add this page to your Home screen first.'
      );
      return;
    }

    setEnabling(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setPushHint(
          'Notifications are blocked for this site. Allow them in the browser settings, then try again.'
        );
        return;
      }

      const registration = await navigator.serviceWorker.ready;
      // An existing subscription is reused: re-subscribing would hand back a
      // different endpoint and leave the old row alerting a phone twice.
      const existing = await registration.pushManager.getSubscription();
      const subscription =
        existing ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapid),
        }));

      const label = window.prompt('Whose phone is this?', 'My phone') ?? '';
      const json = subscription.toJSON() as {
        endpoint?: string;
        keys?: { p256dh?: string; auth?: string };
      };

      const res = await savePushSubscription(
        json.endpoint ?? '',
        { p256dh: json.keys?.p256dh ?? '', auth: json.keys?.auth ?? '' },
        label
      );
      if (!res.ok) {
        toast.error(res.error ?? 'Could not save this device.');
        return;
      }
      toast.success(existing ? 'This phone is already enabled — label updated.' : 'Alerts enabled on this phone.');
      router.refresh();
    } catch (err) {
      console.error(err);
      setPushHint(`Could not enable alerts here: ${String(err)}`);
    } finally {
      setEnabling(false);
    }
  };

  const removeDevice = async (id: string) => {
    const res = await removePushDevice(id);
    if (!res.ok) {
      toast.error(res.error ?? 'Could not remove that device.');
      return;
    }
    setDevices((prev) => prev.filter((d) => d.id !== id));
    toast.success('Device removed.');
    router.refresh();
  };

  /* ------------------------------- test ------------------------------- */

  const runTest = async () => {
    setTesting(true);
    setTestResults(null);
    try {
      const res = await sendTestAlert();
      if (!res.ok) {
        toast.error(res.error ?? 'Could not send the test.');
        return;
      }
      setTestResults(res.data ?? []);
    } finally {
      setTesting(false);
    }
  };

  const CHANNEL_LABEL: Record<ChannelResult['channel'], string> = {
    email: 'Email',
    telegram: 'Telegram',
    push: 'Phone app',
  };

  return (
    <section className="surface-card p-6 sm:p-8">
      <h2 className="font-serif text-xl font-semibold text-brand-ink">Alerts</h2>
      <p className="mt-1 text-sm text-brand-muted">
        Where new bookings, callbacks and messages are announced. Each channel is
        optional — anything not set up is simply skipped.
      </p>

      {/* ---------------------------- Telegram ---------------------------- */}
      <div className="mt-6 rounded-xl border border-brand-line p-5">
        <div className="flex items-center gap-2">
          <Send className="h-4 w-4 text-brand-purple" />
          <h3 className="font-medium text-brand-ink">Phone alerts (Telegram)</h3>
        </div>

        {!telegramConfigured ? (
          <p className="mt-3 rounded-lg bg-brand-cream/60 px-4 py-3 text-sm text-brand-muted">
            <strong className="text-brand-ink">Not configured yet.</strong> Create a bot
            with @BotFather in Telegram, then add{' '}
            <code className="text-brand-ink">TELEGRAM_BOT_TOKEN</code> to the server
            environment and redeploy.
          </p>
        ) : (
          <>
            <ol className="mt-3 space-y-1 text-sm text-brand-muted list-decimal list-inside">
              <li>Install Telegram.</li>
              <li>Search for the bot and press Start.</li>
              <li>Tap Detect below.</li>
            </ol>

            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              disabled={detecting}
              onClick={detect}
            >
              <RefreshCw className={cn('h-3.5 w-3.5', detecting && 'animate-spin')} />
              {detecting ? 'Checking…' : 'Detect new devices'}
            </Button>

            {detected.length > 0 && (
              <ul className="mt-4 space-y-2">
                {detected.map((chat) => (
                  <li
                    key={chat.id}
                    className="flex flex-col gap-2 rounded-lg border border-brand-line bg-brand-cream/40 p-3 sm:flex-row sm:items-end"
                  >
                    <div className="flex-1">
                      <Label htmlFor={`tg-${chat.id}`} className="text-xs">
                        Name this phone
                      </Label>
                      <Input
                        id={`tg-${chat.id}`}
                        value={labels[chat.id] ?? ''}
                        onChange={(e) =>
                          setLabels((prev) => ({ ...prev, [chat.id]: e.target.value }))
                        }
                        placeholder="e.g. Nanna"
                        className="mt-1"
                      />
                    </div>
                    <Button size="sm" onClick={() => addChat(chat)}>
                      Add
                    </Button>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-muted">
                Receiving alerts
              </p>
              {recipients.length === 0 ? (
                <p className="mt-2 text-sm text-brand-muted">
                  Nobody yet. Press Start in the bot, then tap Detect.
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-brand-line">
                  {recipients.map((r) => (
                    <li key={r.id} className="flex items-center justify-between gap-3 py-2">
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-brand-ink">
                          {r.label}
                        </span>
                        <span className="text-xs text-brand-muted">Chat {r.id}</span>
                      </span>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => removeChat(r.id)}
                        className="text-destructive hover:bg-destructive/5 hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </div>

      {/* ------------------------------ Push ------------------------------ */}
      <div className="mt-4 rounded-xl border border-brand-line p-5">
        <div className="flex items-center gap-2">
          <Smartphone className="h-4 w-4 text-brand-teal-deep" />
          <h3 className="font-medium text-brand-ink">Phone alerts (App)</h3>
        </div>
        <p className="mt-2 text-sm text-brand-muted">
          Get a notification on this phone itself. Open this page in Chrome, add it to
          your Home screen, then tap below.
        </p>

        <Button variant="outline" size="sm" className="mt-4" disabled={enabling} onClick={enablePush}>
          <Bell className="h-3.5 w-3.5" />
          {enabling ? 'Enabling…' : 'Enable on this phone'}
        </Button>

        {pushHint && (
          <p className="mt-3 rounded-lg bg-brand-cream/60 px-4 py-3 text-sm text-brand-muted">
            {pushHint}
          </p>
        )}

        <div className="mt-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-muted">
            Enabled devices
          </p>
          {devices.length === 0 ? (
            <p className="mt-2 text-sm text-brand-muted">No phones enabled yet.</p>
          ) : (
            <ul className="mt-2 divide-y divide-brand-line">
              {devices.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3 py-2">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-brand-ink">
                      {d.label || 'Unnamed device'}
                    </span>
                    <span className="text-xs text-brand-muted">
                      Added {istDate(d.created_at)}
                    </span>
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => removeDevice(d.id)}
                    className="text-destructive hover:bg-destructive/5 hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* ------------------------------ Test ------------------------------ */}
      <div className="mt-4 rounded-xl border border-brand-line p-5">
        <h3 className="font-medium text-brand-ink">Check it works</h3>
        <p className="mt-1 text-sm text-brand-muted">
          Sends one harmless message down every channel and reports what each did.
        </p>
        <Button size="sm" className="mt-4" disabled={testing} onClick={runTest}>
          <Bell className="h-3.5 w-3.5" />
          {testing ? 'Sending…' : 'Send test alert'}
        </Button>

        {testResults && (
          <ul className="mt-4 space-y-2">
            {testResults.map((r) => (
              <li
                key={r.channel}
                className="flex items-start gap-2.5 rounded-lg border border-brand-line bg-brand-cream/40 px-3 py-2.5"
              >
                <span
                  aria-hidden
                  className={cn(
                    'mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-white',
                    r.ok ? 'bg-brand-teal' : 'bg-brand-muted'
                  )}
                >
                  {r.ok ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                </span>
                <span className="min-w-0 text-sm">
                  <span className="font-medium text-brand-ink">
                    {CHANNEL_LABEL[r.channel]}
                  </span>
                  <span className="text-brand-muted"> — {r.detail}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
