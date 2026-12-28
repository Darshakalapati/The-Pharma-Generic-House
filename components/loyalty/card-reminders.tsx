'use client';

import * as React from 'react';
import { Bell, BellRing, Loader2 } from 'lucide-react';
import { PRIMARY_BUTTON, TILE } from './styles';
import { reportSetupStep } from './setup-store';
import { cardReminderStatus, removeCardReminder, saveCardReminder } from '@/app/card/actions';

type State =
  | 'loading'
  /** This browser can never show notifications (and it is not an iPhone waiting to be installed). */
  | 'unsupported'
  /** iPhone in Safari: notifications only work once the card is on the home screen. */
  | 'ios-install'
  | 'off'
  | 'on'
  | 'blocked';

export interface ReminderStrings {
  title: string;
  body: string;
  turnOn: string;
  isOn: string;
  isOnBody: string;
  turnOff: string;
  iosHint: string;
  blocked: string;
  failed: string;
}

/** VAPID keys are base64url; the browser wants raw bytes. */
function keyBytes(base64: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = window.atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

const SW_URL = '/card-sw.js';
const SW_SCOPE = '/card/';

/**
 * "Remind me every month" on the customer's card.
 *
 * Turning it on registers the card's own service worker (scope /card/),
 * asks the phone for notification permission, and saves the subscription
 * against this card. A phone that holds several family cards has one
 * subscription, saved once for each card that has reminders on. The reminders themselves are sent by the daily job in
 * app/api/loyalty-reminders.
 *
 * Renders nothing when the server has no VAPID key or the browser cannot do
 * push at all, so the card never shows a button that cannot work.
 */
export function CardReminders({
  token,
  locale,
  strings,
}: {
  token: string;
  locale: 'en' | 'te';
  strings: ReminderStrings;
}) {
  const vapid = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? '';
  const [state, setState] = React.useState<State>('loading');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      const ua = navigator.userAgent;
      const ios = /iPhone|iPad|iPod/.test(ua) || (ua.includes('Mac') && 'ontouchend' in document);
      const standalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true;
      const supported =
        'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

      let next: State;
      if (!supported) next = ios && !standalone ? 'ios-install' : 'unsupported';
      else if (Notification.permission === 'denied') next = 'blocked';
      else {
        next = 'off';
        try {
          const reg = await navigator.serviceWorker.getRegistration(SW_SCOPE);
          const sub = reg && reg.scope.endsWith(SW_SCOPE) ? await reg.pushManager.getSubscription() : null;
          if (sub && Notification.permission === 'granted') {
            // The phone may hold several family cards. Its subscription only
            // means reminders are on for THIS card if this card saved it.
            const json = sub.toJSON() as { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
            const saved = await cardReminderStatus({ token, endpoint: json.endpoint ?? '' });
            if (saved.on) {
              next = 'on';
              // Keep the saved row current (the language may have changed).
              // Best-effort.
              void saveCardReminder({
                token,
                endpoint: json.endpoint ?? '',
                keys: { p256dh: json.keys?.p256dh ?? '', auth: json.keys?.auth ?? '' },
                locale,
              });
            }
          }
        } catch {
          /* stays 'off' */
        }
      }
      if (!cancelled) setState(next);
    })();
    return () => {
      cancelled = true;
    };
  }, [token, locale]);

  const turnOn = async () => {
    setBusy(true);
    setError(false);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setState(permission === 'denied' ? 'blocked' : 'off');
        return;
      }
      const reg = await navigator.serviceWorker.register(SW_URL, { scope: SW_SCOPE });
      // subscribe() needs an active worker; `ready` resolves once this page's
      // most specific registration (the /card/ one) has one.
      await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: keyBytes(vapid),
        }));
      const json = sub.toJSON() as { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
      const res = await saveCardReminder({
        token,
        endpoint: json.endpoint ?? '',
        keys: { p256dh: json.keys?.p256dh ?? '', auth: json.keys?.auth ?? '' },
        locale,
      });
      if (!res.ok) throw new Error('save failed');
      setState('on');
    } catch (err) {
      console.warn('[card] reminders could not be turned on:', err);
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  const turnOff = async () => {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.getRegistration(SW_SCOPE);
      // getRegistration falls back to a wider scope (the admin worker at /) if
      // the card's own worker is missing — never touch that one.
      const sub = reg && reg.scope.endsWith(SW_SCOPE) ? await reg.pushManager.getSubscription() : null;
      if (sub) {
        const res = await removeCardReminder({ token, endpoint: sub.endpoint });
        // Another family card on this phone may still be using the phone's
        // subscription; only drop it when this was the last card.
        if (res.ok && res.others === 0) await sub.unsubscribe();
      }
      setState('off');
    } catch {
      /* leave as is */
    } finally {
      setBusy(false);
    }
  };

  // Tell the "steps left" strip whether this is still to do. Only when the
  // box itself is shown: with no key there is nothing to turn on.
  React.useEffect(() => {
    if (!vapid) return;
    reportSetupStep(
      'reminders',
      state === 'on' ? 'done' : state === 'off' || state === 'ios-install' ? 'todo' : 'none'
    );
    return () => reportSetupStep('reminders', 'none');
  }, [vapid, state]);

  if (!vapid || state === 'loading' || state === 'unsupported') return null;

  return (
    <section id="card-reminders" className={`scroll-mt-24 ${TILE} p-5`}>
      <div className="flex items-center gap-2">
        {state === 'on' ? (
          <BellRing className="h-4 w-4 text-plum" aria-hidden />
        ) : (
          <Bell className="h-4 w-4 text-plum" aria-hidden />
        )}
        <p className="eyebrow">{strings.title}</p>
      </div>

      {state === 'on' ? (
        <div className="mt-2 flex items-start justify-between gap-4">
          <div>
            <p className="font-medium text-plum-deep">{strings.isOn}</p>
            <p className="mt-0.5 text-[0.875rem] leading-relaxed text-plum">{strings.isOnBody}</p>
          </div>
          <button
            type="button"
            onClick={turnOff}
            disabled={busy}
            className="shrink-0 rounded-full border border-plum-deep/30 px-3.5 py-2 text-[0.8125rem] font-medium text-plum active:bg-plum-deep/10 disabled:opacity-60"
          >
            {strings.turnOff}
          </button>
        </div>
      ) : (
        <>
          <p className="mt-2 text-[0.9375rem] leading-relaxed text-plum-deep">{strings.body}</p>
          {state === 'ios-install' && (
            <p className="mt-3 rounded-xl bg-bg px-4 py-3 text-[0.875rem] leading-relaxed text-plum-deep">
              {strings.iosHint}
            </p>
          )}
          {state === 'blocked' && (
            <p className="mt-3 rounded-xl bg-bg px-4 py-3 text-[0.875rem] leading-relaxed text-plum-deep">
              {strings.blocked}
            </p>
          )}
          {state === 'off' && (
            <button
              type="button"
              onClick={turnOn}
              disabled={busy}
              className={`mt-4 ${PRIMARY_BUTTON}`}
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bell className="h-4 w-4" />}
              {strings.turnOn}
            </button>
          )}
          {error && (
            <p role="alert" className="mt-3 text-[0.875rem] text-plum-deep">
              {strings.failed}
            </p>
          )}
        </>
      )}
    </section>
  );
}
