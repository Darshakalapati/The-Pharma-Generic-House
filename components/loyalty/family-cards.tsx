'use client';

import * as React from 'react';
import Link from 'next/link';
import { ChevronRight, Users, X } from 'lucide-react';
import { forgetMeds } from './meds-store';
import { NAME_FONT, TILE } from './styles';

export interface FamilyStrings {
  title: string;
  body: string;
  open: string;
  /** "Remove the card of {name} from this phone" */
  remove: string;
  how: string;
  newCard: string;
}

type Saved = { path: string; name: string };

const KEY = 'pgh-cards';
const PATH = /^\/card\/[A-Za-z0-9_-]{16,64}$/;
/** A household, with room to spare. */
const MAX_CARDS = 8;

function read(): Saved[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    if (!Array.isArray(raw)) return [];
    const seen = new Set<string>();
    return raw
      .filter(
        (c): c is Saved =>
          !!c && typeof c.path === 'string' && PATH.test(c.path) && typeof c.name === 'string'
      )
      .map((c) => ({ path: c.path, name: c.name.slice(0, 80) }))
      .filter((c) => !seen.has(c.path) && !!seen.add(c.path))
      .slice(0, MAX_CARDS);
  } catch {
    return [];
  }
}

function write(cards: Saved[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(cards.slice(0, MAX_CARDS)));
  } catch {
    /* private mode, storage full: the list simply is not kept */
  }
}

/**
 * "Family cards on this phone".
 *
 * Every card opened on this phone is remembered on the phone itself (nothing
 * is sent to the server), so someone who buys for their parents can switch
 * between cards with one tap. Each card is still its own card with its own
 * months, rewards and reminders.
 *
 * Renders nothing until the saved list has been read, and nothing at all if
 * this browser cannot keep one.
 */
export function FamilyCards({
  cardPath,
  name,
  strings,
}: {
  cardPath: string;
  name: string;
  strings: FamilyStrings;
}) {
  const [others, setOthers] = React.useState<Saved[] | null>(null);

  React.useEffect(() => {
    try {
      localStorage.getItem(KEY);
    } catch {
      return; // no storage: leave the section hidden
    }
    const saved = read();
    const without = saved.filter((c) => c.path !== cardPath);
    // This card keeps its place in the list; a new one joins at the end.
    const index = saved.findIndex((c) => c.path === cardPath);
    const mine = { path: cardPath, name };
    const next = index >= 0 ? saved.map((c, i) => (i === index ? mine : c)) : [...without, mine];
    write(next);
    setOthers(next.filter((c) => c.path !== cardPath));
  }, [cardPath, name]);

  const remove = (path: string) => {
    write(read().filter((c) => c.path !== path));
    // Their medicines list was kept on this phone too; it goes with the card.
    forgetMeds(path);
    setOthers((list) => (list ?? []).filter((c) => c.path !== path));
  };

  if (others === null) return null;

  return (
    <section className={`${TILE} p-5`}>
      <div className="flex items-center gap-2">
        <Users className="h-4 w-4 text-plum" aria-hidden />
        <p className="eyebrow">{strings.title}</p>
      </div>

      {others.length === 0 ? (
        <p className="mt-2 text-[0.9375rem] leading-relaxed text-plum-deep">{strings.body}</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {others.map((c) => (
            <li key={c.path} className="flex items-stretch gap-2">
              <Link
                href={c.path}
                className="flex min-h-[3.25rem] min-w-0 flex-1 items-center justify-between gap-3 rounded-xl bg-plum-deep px-4 py-2.5 text-bg active:opacity-90"
              >
                <span className="min-w-0 truncate text-[1.0625rem] font-medium" style={NAME_FONT}>
                  {c.name}
                </span>
                <span className="inline-flex shrink-0 items-center gap-0.5 text-[0.875rem] font-medium text-[#E3D3DE]">
                  {strings.open} <ChevronRight className="h-4 w-4" aria-hidden />
                </span>
              </Link>
              <button
                type="button"
                onClick={() => remove(c.path)}
                aria-label={strings.remove.replace('{name}', c.name)}
                title={strings.remove.replace('{name}', c.name)}
                className="grid w-12 shrink-0 place-items-center rounded-xl border border-plum-deep/25 text-plum active:bg-plum-deep/10"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-3 text-[0.875rem] leading-relaxed text-plum">{strings.how}</p>
      <Link href="/join" className="mt-2 inline-flex min-h-11 items-center text-[0.9375rem] font-semibold text-plum-deep underline decoration-plum/40 underline-offset-4">
        {strings.newCard}
      </Link>
    </section>
  );
}
