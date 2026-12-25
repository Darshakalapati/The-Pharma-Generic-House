'use client';

import * as React from 'react';
import { getDoctorAvailability, cn } from '@/lib/utils';
import { useT } from './i18n/language-provider';
import type { Doctor } from '@/lib/types';

/**
 * "Available today" / "Next: Wed" pill, rendered as the first row of a doctor
 * card's body.
 *
 * Deliberately NOT over the photograph — a badge pinned to the image covers
 * faces, which is the one thing the photo is there for. It sits in the card
 * body instead, above the specialty eyebrow.
 *
 * The row keeps a fixed height whatever it contains, including before mount
 * and for on-request doctors, so cards in a carousel or grid stay aligned.
 *
 * Availability is resolved in an effect because the page can be cached, and a
 * weekday computed on the server would go stale and trip hydration.
 */
export function DoctorAvailabilityBadge({
  doctor,
  className,
}: {
  doctor: Doctor;
  className?: string;
}) {
  const { dict } = useT();
  const [availability, setAvailability] = React.useState<ReturnType<
    typeof getDoctorAvailability
  > | null>(null);

  React.useEffect(() => {
    setAvailability(getDoctorAvailability(doctor, new Date(), dict));
  }, [doctor, dict]);

  // 28px pill + 8px gap, reserved even while empty.
  if (doctor.is_on_request) {
    return <span className={cn('badge quiet', className)}>{dict.doctors.byRequest}</span>;
  }

  // Unknown until the browser has the date; a doctor with no set days shows no badge.
  if (!availability || availability.state === 'on_request') return null;

  const isToday = availability.state === 'today';

  return (
    <span className={cn('badge', !isToday && 'quiet', className)}>
      {isToday && <i aria-hidden />}
      {isToday ? dict.doctors.availableToday : `${dict.doctors.next}: ${availability.day}`}
      {availability.timeRange && <> · {availability.timeRange}</>}
    </span>
  );
}
