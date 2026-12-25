'use client';

import * as React from 'react';
import Image from 'next/image';
import { Calendar, Clock, IndianRupee, ArrowRight } from 'lucide-react';
import { AppointmentDialog } from './appointment-dialog';
import { resolveDoctorPhoto } from '@/lib/images';
import { DoctorAvailabilityBadge } from './doctor-availability-badge';
import { useT } from './i18n/language-provider';
import { DoctorSlots } from './doctor-slots';
import type { Slot } from '@/lib/slots';
import { formatINR, formatTime12, formatSpecialty, formatDays } from '@/lib/utils';
import { initialsOf } from './doctors-carousel';
import type { Doctor } from '@/lib/types';

export function DoctorList({
  doctors,
  whatsappNumber,
  openDoctorId,
  openDate,
  openTime,
}: {
  doctors: Doctor[];
  whatsappNumber: string;
  /** From /doctors?book=<id>&date=&time= — opens that doctor prefilled. */
  openDoctorId?: string;
  openDate?: string;
  openTime?: string;
}) {
  const { dict } = useT();
  const [active, setActive] = React.useState<Doctor | null>(null);
  const [preset, setPreset] = React.useState<Slot | null>(null);

  React.useEffect(() => {
    if (!openDoctorId) return;
    const match = doctors.find((d) => d.id === openDoctorId);
    if (!match) return;
    setActive(match);
    if (openDate && openTime) {
      setPreset({ date: openDate, time: openTime, label: '' });
    }
  }, [openDoctorId, openDate, openTime, doctors]);

  if (doctors.length === 0) {
    return <p className="panel mint nonebox">{dict.doctors.none}</p>;
  }

  return (
    <>
      {doctors.map((d) => (
        <DoctorCard
          key={d.id}
          doctor={d}
          onBook={() => {
            setPreset(null);
            setActive(d);
          }}
          onPickSlot={(slot) => {
            setPreset(slot);
            setActive(d);
          }}
        />
      ))}

      {active && (
        <AppointmentDialog
          doctor={active}
          open={!!active}
          onOpenChange={(v) => {
            if (!v) {
              setActive(null);
              setPreset(null);
            }
          }}
          presetSlot={preset}
          whatsappNumber={whatsappNumber}
        />
      )}
    </>
  );
}

function DoctorCard({
  doctor,
  onBook,
  onPickSlot,
}: {
  doctor: Doctor;
  onBook: () => void;
  onPickSlot: (slot: Slot) => void;
}) {
  const { dict } = useT();
  const specialty = formatSpecialty(doctor.specialty, dict);
  const photo = resolveDoctorPhoto(doctor.photo_url, doctor.name);

  return (
    <article className="dfull">
      <div className="ph">
        {photo ? (
          <Image src={photo} alt={doctor.name} fill sizes="(max-width: 720px) 92vw, 270px" />
        ) : (
          <span className="ini" aria-hidden>
            {initialsOf(doctor.name)}
          </span>
        )}
      </div>

      <div className="inf">
        <DoctorAvailabilityBadge doctor={doctor} />
        <span className="sp">{doctor.is_on_request ? dict.doctors.byRequest : specialty}</span>
        <h2>{doctor.name}</h2>
        {doctor.qualifications?.trim() && <span className="q">{doctor.qualifications}</span>}
        {doctor.bio && <p className="bio">{doctor.bio}</p>}

        {doctor.is_on_request ? (
          <p className="note">{dict.doctors.onRequestNote}</p>
        ) : (
          <div className="rows">
            {doctor.available_days.length > 0 && (
              <span>
                <Calendar className="i" aria-hidden />
                <span>
                  <b>{dict.doctors.days}</b> {formatDays(doctor.available_days, dict)}
                </span>
              </span>
            )}
            {doctor.available_time_start && doctor.available_time_end && (
              <span>
                <Clock className="i" aria-hidden />
                <span>
                  <b>{dict.doctors.time}</b> {formatTime12(doctor.available_time_start)} –{' '}
                  {formatTime12(doctor.available_time_end)}
                </span>
              </span>
            )}
            {doctor.consultation_fee != null && (
              <span>
                <IndianRupee className="i" aria-hidden />
                <span>
                  <b>{dict.doctors.fee}</b> {formatINR(doctor.consultation_fee)}
                </span>
              </span>
            )}
          </div>
        )}

        <DoctorSlots doctor={doctor} onPick={onPickSlot} />

        <div className="go">
          <button type="button" className="btn teal sm" onClick={onBook}>
            {doctor.is_on_request ? dict.doctors.request : dict.doctors.book}
            <ArrowRight className="i" aria-hidden />
          </button>
        </div>
      </div>
    </article>
  );
}
