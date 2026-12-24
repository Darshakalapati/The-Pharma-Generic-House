import { CYCLE_MONTHS, LOYALTY_DISCOUNT_PERCENT, STREAK_MONTHS } from '@/lib/loyalty';
import { cn } from '@/lib/utils';

/**
 * Fourteen marks: twelve streak months, then the two 50% months. `completed`
 * fills from the left; `current` rings the month this visit counts as.
 * Plain markup with no hooks, so it renders in server and client trees alike.
 */
export function StreakMeter({
  completed,
  current,
  className,
  offLabel = `${LOYALTY_DISCOUNT_PERCENT}% off`,
  tone = 'default',
}: {
  completed: number;
  current?: number;
  className?: string;
  /** Label under the two bonus months; the card passes it in Telugu. */
  offLabel?: string;
  /** 'plum' is the customer card's look: plum only, no teal. */
  tone?: 'default' | 'plum';
}) {
  const plum = tone === 'plum';
  return (
    <div className={cn('w-full', className)}>
      <ol className="grid grid-cols-7 gap-x-2 gap-y-3" aria-label={`${completed} of ${CYCLE_MONTHS} months`}>
        {Array.from({ length: CYCLE_MONTHS }, (_, i) => {
          const n = i + 1;
          const done = n <= completed;
          const bonus = n > STREAK_MONTHS;
          const isCurrent = current === n && !done;
          return (
            <li key={n} className="flex flex-col items-center gap-1">
              <span
                className={cn(
                  'grid aspect-square w-full max-w-[2.5rem] place-items-center rounded-full text-[0.75rem] font-semibold tabular-nums transition-colors',
                  done && !bonus && (plum ? 'bg-plum-deep text-bg' : 'bg-plum text-bg'),
                  done && bonus && (plum ? 'bg-plum-deep text-bg' : 'bg-teal text-white'),
                  !done && !bonus && (plum ? 'border border-plum-deep/25 bg-bg text-plum' : 'border border-line bg-white text-ink-faint'),
                  !done &&
                    bonus &&
                    (plum
                      ? 'border border-dashed border-plum bg-plum-tint text-plum-deep'
                      : 'border border-dashed border-teal/50 bg-teal-tint text-teal-deep'),
                  isCurrent && (plum ? 'ring-2 ring-plum/50 ring-offset-2 ring-offset-[#F0E9E6]' : 'ring-2 ring-plum/40 ring-offset-2 ring-offset-bg')
                )}
              >
                {n}
              </span>
              {bonus && (
                <span
                  className={cn(
                    'text-[0.625rem] font-semibold text-center uppercase leading-tight tracking-[0.08em]',
                    plum ? 'text-plum' : 'text-teal-deep'
                  )}
                >
                  {offLabel}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
