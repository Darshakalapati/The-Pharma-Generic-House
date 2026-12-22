'use client';

import * as React from 'react';
import { Share, Plus, MoreVertical, X } from 'lucide-react';

type Platform = 'ios' | 'android' | 'other';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'pgh-card-home-hint-dismissed';

/**
 * "Keep this card on your phone" helper.
 *
 * - Already opened from the home screen → renders nothing.
 * - Android Chrome that offers the install prompt → one button.
 * - iPhone → the two taps in Safari (Share, then Add to Home Screen).
 * - Anything else → the browser-menu route.
 *
 * Also remembers the card link on this phone, so a later visit to /card on
 * the same phone can find it again.
 */
export function AddToHome({ cardPath }: { cardPath: string }) {
  const [platform, setPlatform] = React.useState<Platform | null>(null);
  const [standalone, setStandalone] = React.useState(true);
  const [dismissed, setDismissed] = React.useState(false);
  const [promptEvent, setPromptEvent] = React.useState<BeforeInstallPromptEvent | null>(null);

  React.useEffect(() => {
    const ua = navigator.userAgent;
    const ios = /iPhone|iPad|iPod/.test(ua) || (ua.includes('Mac') && 'ontouchend' in document);
    setPlatform(ios ? 'ios' : /Android/.test(ua) ? 'android' : 'other');
    setStandalone(
      window.matchMedia('(display-mode: standalone)').matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true
    );
    try {
      setDismissed(localStorage.getItem(DISMISS_KEY) === '1');
      localStorage.setItem('pgh-card-path', cardPath);
    } catch {
      /* private mode: nothing to remember */
    }

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPromptEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, [cardPath]);

  if (platform === null || standalone || dismissed) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      /* ignore */
    }
  };

  const install = async () => {
    if (!promptEvent) return;
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    if (outcome === 'accepted') setStandalone(true);
    setPromptEvent(null);
  };

  return (
    <section className="relative rounded-2xl border border-line bg-white p-5 shadow-soft">
      <button
        type="button"
        onClick={dismiss}
        aria-label="Hide this tip"
        className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full text-ink-faint hover:bg-sand"
      >
        <X className="h-4 w-4" />
      </button>
      <h2 className="pr-8 font-serif text-[1.125rem] font-medium tracking-[-0.01em] text-ink">
        Keep this card on your phone
      </h2>

      {promptEvent ? (
        <>
          <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-ink-muted">
            Add it to your home screen and it opens like an app.
          </p>
          <button
            type="button"
            onClick={install}
            className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-plum text-[0.9375rem] font-medium text-bg active:bg-plum-deep"
          >
            <Plus className="h-4 w-4" /> Add to home screen
          </button>
        </>
      ) : platform === 'ios' ? (
        <ol className="mt-3 space-y-2.5 text-[0.9375rem] leading-snug text-ink">
          <li className="flex items-center gap-3">
            <Step n={1} />
            <span>
              Open this page in <strong>Safari</strong> and tap{' '}
              <Share className="inline h-4 w-4 -translate-y-0.5 text-[#007AFF]" aria-label="Share" />{' '}
              at the bottom
            </span>
          </li>
          <li className="flex items-center gap-3">
            <Step n={2} />
            <span>
              Choose <strong>Add to Home Screen</strong>
            </span>
          </li>
        </ol>
      ) : (
        <ol className="mt-3 space-y-2.5 text-[0.9375rem] leading-snug text-ink">
          <li className="flex items-center gap-3">
            <Step n={1} />
            <span>
              Tap <MoreVertical className="inline h-4 w-4 -translate-y-0.5" aria-label="menu" /> at
              the top of Chrome
            </span>
          </li>
          <li className="flex items-center gap-3">
            <Step n={2} />
            <span>
              Choose <strong>Add to Home screen</strong>
            </span>
          </li>
        </ol>
      )}
    </section>
  );
}

function Step({ n }: { n: number }) {
  return (
    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-plum-tint text-[0.8125rem] font-semibold text-plum">
      {n}
    </span>
  );
}
