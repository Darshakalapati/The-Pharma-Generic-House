import { OpenStatus } from './open-status';
import { LanguageToggle } from './language-toggle';
import type { Dictionary } from '@/lib/i18n/types';
import type { Schedule } from '@/lib/hours';

/** The thin strip above the header: where the shop is, whether it is open, and the language switch. */
export function UtilityBar({
  schedule,
  dict,
}: {
  schedule: Schedule;
  dict: Dictionary;
}) {
  return (
    <div className="util">
      <div className="util-in">
        <span className="tag1">{dict.hero.estTagline}</span>
        <span className="r">
          <OpenStatus schedule={schedule} />
          <LanguageToggle />
        </span>
      </div>
    </div>
  );
}
