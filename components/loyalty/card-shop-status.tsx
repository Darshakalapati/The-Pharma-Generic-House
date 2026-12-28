'use client';

import * as React from 'react';
import { getOpenStatus, type Schedule } from '@/lib/hours';
import type { Dictionary } from '@/lib/i18n/types';
import { TILE } from './styles';

/** Just the words `getOpenStatus` needs, so the whole dictionary is not sent to the phone. */
export interface ShopStatusWords {
  status: Dictionary['status'];
  days: Dictionary['common']['days'];
}

const REFRESH_MS = 60_000;

/**
 * Whether the shop is open, on the card: "Open now · closes 9:30 PM".
 *
 * Worked out on the phone, in shop time, and refreshed every minute and
 * whenever the card comes back to the front — a card left open on the home
 * screen must never keep saying "Open now" after closing time. Until then it
 * shows no status, so the server and the phone cannot disagree.
 *
 * `tile` is the box on the first screen (the status in large type, the detail
 * under it); `line` is a single line for the Shop tab.
 */
export function CardShopStatus({
  schedule,
  words,
  variant = 'line',
  label,
}: {
  schedule: Schedule;
  words: ShopStatusWords;
  variant?: 'line' | 'tile';
  /** The tile's small heading, e.g. "The shop". */
  label?: string;
}) {
  const [status, setStatus] = React.useState<ReturnType<typeof getOpenStatus> | null>(null);

  React.useEffect(() => {
    const dict = { status: words.status, common: { days: words.days } } as unknown as Dictionary;
    const tick = () => setStatus(getOpenStatus(schedule, new Date(), dict));
    tick();
    const id = window.setInterval(tick, REFRESH_MS);
    const onShow = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onShow);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onShow);
    };
  }, [schedule, words]);

  // Open: a full dot. Closing soon: a lighter one. Closed: an empty ring.
  const dot = !status
    ? ''
    : status.state === 'open'
      ? 'bg-plum'
      : status.state === 'closing-soon'
        ? 'bg-plum-soft'
        : 'border-2 border-plum';

  if (variant === 'tile') {
    const [head, ...rest] = status ? status.label.split(' · ') : [''];
    return (
      <div className={`${TILE} px-4 py-3`}>
        <p className="text-[0.75rem] text-plum">{label}</p>
        <p className="mt-1 flex min-h-[1.625rem] items-center gap-2 font-serif text-[1.3125rem] font-medium leading-tight tracking-[-0.015em]">
          {status && (
            <>
              <span aria-hidden className={`block h-2.5 w-2.5 shrink-0 rounded-full ${dot}`} />
              {head}
            </>
          )}
        </p>
        {/* Balanced, so a long line ("opens tomorrow 9:30 AM") never leaves "AM" on its own. */}
        <p className="mt-0.5 min-h-[1.25rem] text-balance text-[0.8125rem] text-plum">{rest.join(' · ')}</p>
      </div>
    );
  }

  if (!status) return null;
  return (
    <p className="flex items-center gap-2 text-[0.9375rem] font-medium">
      <span aria-hidden className={`block h-2.5 w-2.5 shrink-0 rounded-full ${dot}`} />
      {status.label}
    </p>
  );
}
