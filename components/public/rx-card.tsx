import { formatHoursSegments, type Schedule } from '@/lib/hours';
import type { Dictionary } from '@/lib/i18n/types';

/** The shop's promise, written out like a prescription slip. */
export function RxCard({
  dict,
  schedule,
}: {
  dict: Dictionary;
  schedule: Schedule;
}) {
  const hours = formatHoursSegments(schedule, dict);

  return (
    <div className="rx">
      <div className="top">
        <span className="mark" aria-hidden>
          ℞
        </span>
        <span className="kick">{dict.rx.eyebrow}</span>
      </div>

      <dl>
        <div className="row">
          <dt>{dict.rx.forLabel}</dt>
          <dd>{dict.rx.forValue}</dd>
        </div>
        <div className="row">
          <dt>{dict.rx.fromLabel}</dt>
          <dd>{dict.rx.fromValue}</dd>
        </div>
        <div className="row">
          <dt>{dict.rx.directionsLabel}</dt>
          <dd>
            {/* Each day-range stays whole, so a wrap lands between ranges. */}
            <span className="nw">{dict.rx.visitAnyDay}</span>
            {hours.map((seg) => (
              <span key={seg.label}>
                <span aria-hidden> · </span>
                <span className="nw">
                  {seg.label} {seg.hours}
                </span>
              </span>
            ))}
          </dd>
        </div>
        <div className="row">
          <dt>{dict.rx.refillsLabel}</dt>
          <dd>{dict.rx.refillsValue}</dd>
        </div>
      </dl>

      <p className="sig">
        <b>{dict.rx.signature}</b>
        {dict.rx.founderLabel}
      </p>
    </div>
  );
}
