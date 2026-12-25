'use client';

import * as React from 'react';
import { getOpenStatus, type Schedule } from '@/lib/hours';
import { useT } from './i18n/language-provider';
import { cn } from '@/lib/utils';

const REFRESH_MS = 60_000;

/**
 * Live "Open now" pill.
 *
 * The status is computed from wall-clock time in Asia/Kolkata, never the
 * visitor's own zone — a customer in London still sees whether the shop in
 * Vijayawada is open. It renders nothing until after mount, because the server
 * and the client would otherwise disagree about "now" and React would flag a
 * hydration mismatch.
 */
export function OpenStatus({
  schedule,
  className,
}: {
  schedule: Schedule;
  className?: string;
}) {
  const { dict } = useT();
  // Unknown until the browser has the time: the server cannot say whether the
  // shop is open for the person looking, so nothing is drawn before then.
  const [status, setStatus] = React.useState<ReturnType<typeof getOpenStatus> | null>(
    null
  );

  React.useEffect(() => {
    const tick = () => setStatus(getOpenStatus(schedule, new Date(), dict));
    tick();
    const id = window.setInterval(tick, REFRESH_MS);
    return () => window.clearInterval(id);
  }, [schedule, dict]);

  if (!status) return null;

  return (
    <span
      className={cn(
        'open',
        status.state === 'closing-soon' && 'soon',
        status.state !== 'open' && status.state !== 'closing-soon' && 'shut',
        className
      )}
    >
      <i aria-hidden />
      {status.label}
    </span>
  );
}
