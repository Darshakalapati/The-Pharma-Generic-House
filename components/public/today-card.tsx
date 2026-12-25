'use client';

import * as React from 'react';
import Link from 'next/link';
import { getOpenStatus, type Schedule } from '@/lib/hours';
import { getDoctorAvailability, cn } from '@/lib/utils';
import { fillTemplate, testDayParams, type TestDay } from '@/lib/test-day';
import { useT } from './i18n/language-provider';
import type { Doctor } from '@/lib/types';

const REFRESH_MS = 60_000;

/** Days until the next Sunday in shop time; 0 when today is Sunday. */
function daysUntilSunday(weekday: string): number {
  const order = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const i = order.indexOf(weekday);
  if (i < 0) return 0;
  return 6 - i;
}

/**
 * A live snapshot of the shop: open state, which doctors are in today, and how
 * far off Sunday's Test Day is.
 *
 * Everything resolves after mount in Asia/Kolkata — the page can be cached, so
 * a "today" computed on the server would go stale within hours and a
 * server/client mismatch would trip hydration.
 */
export function TodayCard({
  doctors,
  schedule,
  testDay,
  className,
}: {
  doctors: Doctor[];
  schedule: Schedule;
  testDay: TestDay;
  className?: string;
}) {
  const { dict, locale } = useT();
  const [now, setNow] = React.useState<Date | null>(null);

  React.useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = window.setInterval(tick, REFRESH_MS);
    return () => window.clearInterval(id);
  }, []);

  // The time is only known in the browser. Until then the card holds its
  // place with its heading, so the row beside it does not jump.
  if (!now) {
    return (
      <div className={cn('today', className)}>
        <div className="hd3">{dict.today.eyebrow}</div>
      </div>
    );
  }

  const status = getOpenStatus(schedule, now, dict);
  const dateLabel = new Intl.DateTimeFormat(locale === 'te' ? 'te-IN' : 'en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(now);

  const weekday = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
  }).format(now);

  // Doctors consulting today, earliest first.
  const todaysDoctors = doctors
    .filter((d) => !d.is_on_request)
    .map((d) => ({ doctor: d, availability: getDoctorAvailability(d, now, dict) }))
    .filter((x) => x.availability.state === 'today')
    .sort((a, b) =>
      (a.doctor.available_time_start ?? '').localeCompare(b.doctor.available_time_start ?? '')
    );

  const untilSunday = daysUntilSunday(weekday);
  const testDayLine =
    untilSunday === 0
      ? fillTemplate(dict.today.testDayToday, testDayParams(testDay, locale))
      : untilSunday === 1
        ? dict.today.testDayTomorrow
        : dict.today.testDayIn.replace('{n}', String(untilSunday));

  return (
    <div className={cn('today', className)}>
      <div className="hd3">
        {dict.today.eyebrow}
        <span>{dateLabel}</span>
      </div>

      <p>
        <span
          className={cn(
            'open',
            status.state === 'closing-soon' && 'soon',
            status.state === 'closed' && 'shut'
          )}
        >
          <i aria-hidden />
          {status.label}
        </span>
      </p>

      {todaysDoctors.length === 0 ? (
        <p>{dict.today.noDoctors}</p>
      ) : (
        todaysDoctors.map(({ doctor, availability }) => (
          <p key={doctor.id}>
            <b>{doctor.name}</b>
            {availability.timeRange && <span>{availability.timeRange}</span>}
          </p>
        ))
      )}

      <p>
        <span>{testDayLine}</span>
        <Link href="/tests" className="tlink sm">
          {dict.today.book}
        </Link>
      </p>
    </div>
  );
}
