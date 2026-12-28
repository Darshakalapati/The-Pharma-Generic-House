'use client';

import * as React from 'react';
import { Share, Plus, MoreVertical, X } from 'lucide-react';
import { PRIMARY_BUTTON, TILE } from './styles';
import { reportSetupStep } from './setup-store';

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
export interface AddToHomeStrings {
  title: string;
  installBody: string;
  installButton: string;
  iosStep1: string;
  iosStep2: string;
  androidStep1: string;
  androidStep2: string;
  hide: string;
}

/**
 * Render a step template: {icon} becomes the given icon, *text* becomes bold.
 * Lets the same sentence be reordered freely in Telugu.
 */
function StepText({ text, icon }: { text: string; icon?: React.ReactNode }) {
  return (
    <span>
      {text.split(/(\{icon\}|\*[^*]+\*)/).map((part, i) =>
        part === '{icon}' ? (
          <React.Fragment key={i}>{icon}</React.Fragment>
        ) : part.startsWith('*') && part.endsWith('*') && part.length > 2 ? (
          <strong key={i}>{part.slice(1, -1)}</strong>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        )
      )}
    </span>
  );
}

export function AddToHome({ cardPath, strings }: { cardPath: string; strings: AddToHomeStrings }) {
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

  // Tell the "steps left" strip whether this is still to do.
  React.useEffect(() => {
    reportSetupStep('home', platform === null ? 'none' : standalone ? 'done' : dismissed ? 'none' : 'todo');
    return () => reportSetupStep('home', 'none');
  }, [platform, standalone, dismissed]);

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
    <section id="card-home" className={`relative scroll-mt-24 ${TILE} p-5`}>
      <button
        type="button"
        onClick={dismiss}
        aria-label={strings.hide}
        className="absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-full text-plum active:bg-plum-deep/10"
      >
        <X className="h-4 w-4" />
      </button>
      <h2 className="pr-10 font-serif text-[1.125rem] font-medium tracking-[-0.01em] text-plum-deep">
        {strings.title}
      </h2>

      {promptEvent ? (
        <>
          <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-plum">{strings.installBody}</p>
          <button
            type="button"
            onClick={install}
            className={`mt-4 ${PRIMARY_BUTTON}`}
          >
            <Plus className="h-4 w-4" /> {strings.installButton}
          </button>
        </>
      ) : platform === 'ios' ? (
        <ol className="mt-3 space-y-2.5 text-[0.9375rem] leading-snug text-plum-deep">
          <li className="flex items-center gap-3">
            <Step n={1} />
            <StepText
              text={strings.iosStep1}
              icon={<Share className="inline h-4 w-4 -translate-y-0.5 text-plum" aria-label="Share" />}
            />
          </li>
          <li className="flex items-center gap-3">
            <Step n={2} />
            <StepText text={strings.iosStep2} />
          </li>
        </ol>
      ) : (
        <ol className="mt-3 space-y-2.5 text-[0.9375rem] leading-snug text-plum-deep">
          <li className="flex items-center gap-3">
            <Step n={1} />
            <StepText
              text={strings.androidStep1}
              icon={<MoreVertical className="inline h-4 w-4 -translate-y-0.5" aria-label="menu" />}
            />
          </li>
          <li className="flex items-center gap-3">
            <Step n={2} />
            <StepText text={strings.androidStep2} />
          </li>
        </ol>
      )}
    </section>
  );
}

function Step({ n }: { n: number }) {
  return (
    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-plum-deep text-[0.8125rem] font-semibold text-bg">
      {n}
    </span>
  );
}
