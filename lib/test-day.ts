import { formatClock } from '@/lib/hours';
import type { Locale } from '@/lib/i18n/types';

/**
 * Sunday Test Day: the walk-in window for lab tests, and how quickly the
 * technician reaches the shop on any other day.
 *
 * These used to be typed out by hand in a dozen sentences, which is how the
 * site came to state three different windows at once. They are now settings,
 * and every sentence takes them as {start}, {end} and {minutes}.
 *
 * Free of server-only imports, so client components can use it too.
 */
export interface TestDay {
  /** 24-hour "HH:MM". */
  start: string;
  /** 24-hour "HH:MM". */
  end: string;
  technicianMinutes: number;
}

/** Used whenever the settings rows are missing or malformed. */
export const TEST_DAY_DEFAULTS: TestDay = {
  start: '10:00',
  end: '12:00',
  technicianMinutes: 45,
};

const CLOCK = /^([01]?\d|2[0-3]):[0-5]\d$/;

export function isClockTime(value: unknown): value is string {
  return typeof value === 'string' && CLOCK.test(value);
}

/** Minutes since midnight for a valid "HH:MM". */
export function clockToMinutes(time: string): number {
  const [h, m] = time.split(':');
  return parseInt(h, 10) * 60 + parseInt(m, 10);
}

/** Pick the Test Day fields out of the shop settings. */
export function testDayOf(settings: {
  test_day_start: string;
  test_day_end: string;
  technician_minutes: number;
}): TestDay {
  return {
    start: settings.test_day_start,
    end: settings.test_day_end,
    technicianMinutes: settings.technician_minutes,
  };
}

/**
 * Telugu names the part of the day rather than using AM/PM:
 * "10:00" → "ఉదయం 10", "12:00" → "మధ్యాహ్నం 12", "17:30" → "సాయంత్రం 5:30".
 */
function formatClockTe(time: string): string {
  const [hRaw, mRaw] = time.split(':');
  const h = parseInt(hRaw, 10);
  const m = parseInt(mRaw ?? '0', 10);
  if (Number.isNaN(h)) return time;
  const part =
    h < 4 ? 'రాత్రి' : h < 12 ? 'ఉదయం' : h < 16 ? 'మధ్యాహ్నం' : h < 19 ? 'సాయంత్రం' : 'రాత్రి';
  const hh = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${part} ${hh}` : `${part} ${hh}:${String(m).padStart(2, '0')}`;
}

/** The values the dictionaries' {start}, {end} and {minutes} tokens take. */
export function testDayParams(
  testDay: TestDay,
  locale: Locale
): Record<string, string | number> {
  const clock = locale === 'te' ? formatClockTe : formatClock;
  return {
    start: clock(testDay.start),
    end: clock(testDay.end),
    minutes: testDay.technicianMinutes,
  };
}

/** Replace {token} placeholders. Same behaviour as `t` in lib/i18n, minus its
 *  server-only import. */
export function fillTemplate(
  template: string,
  params: Record<string, string | number>
): string {
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    key in params ? String(params[key]) : match
  );
}
