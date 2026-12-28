'use client';

import * as React from 'react';
import { Bell, ChevronRight, Smartphone, X } from 'lucide-react';
import { TILE } from './styles';
import { useSetupSteps } from './setup-store';

const HIDE_KEY = 'pgh-card-setup-hidden';

export interface SetupStrings {
  /** "1 small step left" */
  one: string;
  /** "2 small steps left" */
  two: string;
  home: string;
  reminders: string;
  hide: string;
}

/**
 * "2 small steps left", right under the passbook.
 *
 * A new member gets the most from the card once it is on the home screen and
 * reminders are on, but both boxes sit at the bottom of the tab. This strip
 * names what is still to do and takes them there. It shows nothing once both
 * are done, on a phone that cannot do either, or after the member hides it.
 */
export function CardSetup({ strings }: { strings: SetupStrings }) {
  const steps = useSetupSteps();
  // Hidden until this phone's choice is known, so it never flashes up.
  const [hidden, setHidden] = React.useState(true);
  const timer = React.useRef<number | null>(null);

  React.useEffect(() => {
    try {
      setHidden(localStorage.getItem(HIDE_KEY) === '1');
    } catch {
      setHidden(false);
    }
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  const rows = [
    steps.home === 'todo' ? { id: 'card-home', label: strings.home, Icon: Smartphone } : null,
    steps.reminders === 'todo' ? { id: 'card-reminders', label: strings.reminders, Icon: Bell } : null,
  ].filter((row): row is NonNullable<typeof row> => row !== null);

  if (hidden || rows.length === 0) return null;

  const hide = () => {
    setHidden(true);
    try {
      localStorage.setItem(HIDE_KEY, '1');
    } catch {
      /* private mode: hidden for this visit only */
    }
  };

  /** Bring that box into view and mark it for a moment. */
  const show = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    document.querySelectorAll('.card-shortcut-target').forEach((n) => n.classList.remove('card-shortcut-target'));
    el.classList.add('card-shortcut-target');
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => el.classList.remove('card-shortcut-target'), 4000);
  };

  const title = rows.length === 1 ? strings.one : strings.two;

  return (
    <section aria-label={title} className={`relative ${TILE} px-5 pb-1.5 pt-4`}>
      <p className="eyebrow pr-10 font-semibold">{title}</p>
      <button
        type="button"
        onClick={hide}
        aria-label={strings.hide}
        className="absolute right-1.5 top-0.5 grid h-11 w-11 place-items-center rounded-full text-plum active:bg-plum-deep/10"
      >
        <X className="h-4 w-4" />
      </button>
      <ul className="mt-2 divide-y divide-plum-deep/10">
        {rows.map(({ id, label, Icon }) => (
          <li key={id}>
            <button
              type="button"
              onClick={() => show(id)}
              className="flex min-h-12 w-full items-center gap-3 py-2 text-left text-[0.9375rem] font-medium leading-snug text-plum-deep active:bg-plum-deep/[0.06]"
            >
              <Icon className="h-[1.125rem] w-[1.125rem] shrink-0 text-plum" aria-hidden />
              <span className="min-w-0 flex-1">{label}</span>
              <ChevronRight className="h-4 w-4 shrink-0 text-plum" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
