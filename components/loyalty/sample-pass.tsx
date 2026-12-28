import { NAME_FONT } from './styles';

/**
 * A small picture of the card for the sign-up page: a made-up member a few
 * months in, in the passbook's own look. It is one image to a screen reader
 * (the label says what it is), so nothing inside is read out twice.
 */
export function SamplePass({
  label,
  name,
  level,
  months,
  total,
  lead,
  rest,
}: {
  /** What the picture is, for screen readers. */
  label: string;
  name: string;
  level: string;
  months: number;
  total: number;
  /** The bold start of the line under the name, then the rest of it. */
  lead: string;
  rest: string;
}) {
  const r = 26;
  const around = 2 * Math.PI * r;
  const done = (Math.min(months, total) / total) * around;

  return (
    <div
      role="img"
      aria-label={label}
      className="rounded-[1.375rem] bg-plum-deep px-5 pb-[1.125rem] pt-5 text-bg shadow-[0_14px_30px_-16px_rgba(74,30,66,0.6)]"
    >
      <div className="flex items-center justify-between gap-4" aria-hidden>
        <div className="min-w-0">
          <p
            className="font-serif text-[1.375rem] font-medium leading-[1.1] tracking-[-0.02em]"
            style={NAME_FONT}
          >
            {name}
          </p>
          <p className="eyebrow mt-2 font-semibold text-[#E3D3DE]">{level}</p>
        </div>
        <div className="relative h-[3.75rem] w-[3.75rem] shrink-0">
          <svg viewBox="0 0 60 60" className="h-full w-full -rotate-90">
            <circle cx="30" cy="30" r={r} fill="none" stroke="#FFFFFF" strokeOpacity="0.2" strokeWidth="6" />
            <circle
              cx="30"
              cy="30"
              r={r}
              fill="none"
              stroke="#FAF6F0"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={`${done.toFixed(1)} ${around.toFixed(1)}`}
            />
          </svg>
          <p className="absolute inset-0 grid place-items-center text-[1rem] font-semibold leading-none">
            <span>
              {months}
              <span className="font-normal text-[#E3D3DE]">/{total}</span>
            </span>
          </p>
        </div>
      </div>
      <p className="mt-3 text-[0.8125rem] leading-[1.45] text-[#E3D3DE]" aria-hidden>
        <span className="font-semibold text-bg">{lead}</span> {rest}
      </p>
    </div>
  );
}
