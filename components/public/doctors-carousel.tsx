'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { formatINR, formatTime12, formatSpecialty, formatDays } from '@/lib/utils';
import { resolveDoctorPhoto } from '@/lib/images';
import { DoctorAvailabilityBadge } from './doctor-availability-badge';
import { DoctorSlots } from './doctor-slots';
import { useT } from './i18n/language-provider';
import type { Doctor } from '@/lib/types';

/** First letters of a name, for the card of a doctor with no photo yet: "K.C. Shekhar" → "KS". */
export function initialsOf(name: string) {
  const words = name
    .replace(/^dr\.?\s+/i, '')
    .split(/\s+/)
    .filter(Boolean);
  const first = words[0]?.[0] ?? '';
  const last = words.length > 1 ? words[words.length - 1][0] : '';
  return (first + last).toUpperCase();
}

/**
 * The doctors on the home page: one card each, side by side on a wide screen
 * and stacked on a phone. Every active doctor is shown; more doctors simply
 * make another row.
 */
export function DoctorsCarousel({ doctors }: { doctors: Doctor[] }) {
  const { dict } = useT();
  const router = useRouter();

  return (
    <div className="g4">
      {doctors.map((d) => {
        const photo = resolveDoctorPhoto(d.photo_url, d.name);
        const scheduled =
          !d.is_on_request &&
          d.available_days.length > 0 &&
          d.available_time_start &&
          d.available_time_end;

        return (
          <article key={d.id} className="dcard">
            <div className="ph">
              {photo ? (
                <Image src={photo} alt={d.name} fill sizes="(max-width: 720px) 92vw, 300px" />
              ) : (
                <span className="ini" aria-hidden>
                  {initialsOf(d.name)}
                </span>
              )}
            </div>

            <DoctorAvailabilityBadge doctor={d} />
            <span className="sp">
              {d.is_on_request ? dict.doctors.byRequest : formatSpecialty(d.specialty, dict)}
            </span>
            <b className="nm">{d.name}</b>
            {d.qualifications?.trim() && <span className="q">{d.qualifications}</span>}
            {d.bio && <span className="bio">{d.bio}</span>}

            {scheduled && (
              <span className="tm">
                {formatDays(d.available_days, dict)} · {formatTime12(d.available_time_start!)} –{' '}
                {formatTime12(d.available_time_end!)}
              </span>
            )}
            {d.consultation_fee != null && (
              <span className="fee">{formatINR(d.consultation_fee)}</span>
            )}

            <DoctorSlots
              doctor={d}
              onPick={(slot) =>
                router.push(
                  `/doctors?book=${d.id}&date=${slot.date}&time=${encodeURIComponent(slot.time)}`
                )
              }
            />

            <Link href="/doctors" className="btn white sm">
              {d.is_on_request ? dict.doctors.request : dict.doctors.book}
            </Link>
          </article>
        );
      })}
    </div>
  );
}
