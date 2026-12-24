'use client';

import * as React from 'react';
import { getOpenStatus, type Schedule } from '@/lib/hours';
import type { Dictionary } from '@/lib/i18n/types';

/** Just the words `getOpenStatus` needs, so the whole dictionary is not sent to the phone. */
export interface ShopStatusWords {
  status: Dictionary['status'];
  days: Dictionary['common']['days'];
}

const REFRESH_MS = 60_000;

/**
 * "Open now · closes 9:30 PM" on the card.
 *
 * Worked out on the phone, in shop time, and refreshed every minute and
 * whenever the card comes back to the front — a card left open on the home
 * screen must never keep saying "Open now" after closing time. Renders
 * nothing until then, so the server and the phone cannot disagree.
 */
export function CardShopStatus({ schedule, words }: { schedule: Schedule; words: ShopStatusWords }) {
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

  if (!status) return null;

  const dot =
    status.state === 'open' ? 'bg-teal' : status.state === 'closing-soon' ? 'bg-[#D4A24C]' : 'bg-ink-faint';

  return (
    <p className="flex items-center gap-2 text-[0.9375rem] font-medium text-ink">
      <span aria-hidden className={`block h-2.5 w-2.5 shrink-0 rounded-full ${dot}`} />
      {status.label}
    </p>
  );
}
