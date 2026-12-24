'use client';

import * as React from 'react';

/**
 * "My medicines": the member's own list of regular medicines.
 *
 * It lives ONLY on the phone (localStorage), one list per card, and is never
 * sent to the server. A card link can be opened by anyone who has it, so the
 * list must not be part of the card itself; it leaves the phone only inside
 * the WhatsApp order the member chooses to send.
 */
export const MAX_MEDS = 30;
export const MAX_MED_LENGTH = 80;

const EVENT = 'pgh-meds-changed';
const key = (cardPath: string) => `pgh-meds:${cardPath}`;

/** Tidy one entry: single spaces, no line breaks, capped length. */
export function cleanMed(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, MAX_MED_LENGTH);
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

export function readMeds(cardPath: string): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(key(cardPath)) ?? '[]');
    if (!Array.isArray(raw)) return [];
    const out: string[] = [];
    for (const item of raw) {
      if (typeof item !== 'string') continue;
      const med = cleanMed(item);
      if (med && !out.some((m) => same(m, med))) out.push(med);
      if (out.length >= MAX_MEDS) break;
    }
    return out;
  } catch {
    return [];
  }
}

function writeMeds(cardPath: string, meds: string[]) {
  try {
    if (meds.length === 0) localStorage.removeItem(key(cardPath));
    else localStorage.setItem(key(cardPath), JSON.stringify(meds.slice(0, MAX_MEDS)));
  } catch {
    /* private mode or storage full: the list is simply not kept */
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: cardPath }));
}

/** Forget a card's list, e.g. when the card is removed from this phone. */
export function forgetMeds(cardPath: string) {
  writeMeds(cardPath, []);
}

/**
 * The list for one card, shared by every part of the page that shows it.
 * `meds` is null until it has been read on the phone, and stays null if this
 * browser cannot keep one — callers then leave the feature out.
 */
export function useMeds(cardPath: string) {
  const [meds, setMeds] = React.useState<string[] | null>(null);

  React.useEffect(() => {
    try {
      localStorage.getItem(key(cardPath));
    } catch {
      return;
    }
    const load = () => setMeds(readMeds(cardPath));
    load();
    const onChange = (e: Event) => {
      if ((e as CustomEvent<string>).detail === cardPath) load();
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === key(cardPath)) load();
    };
    window.addEventListener(EVENT, onChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(EVENT, onChange);
      window.removeEventListener('storage', onStorage);
    };
  }, [cardPath]);

  const add = React.useCallback(
    (text: string): boolean => {
      const med = cleanMed(text);
      if (!med) return false;
      const current = readMeds(cardPath);
      if (current.some((m) => same(m, med))) return true;
      if (current.length >= MAX_MEDS) return false;
      writeMeds(cardPath, [...current, med]);
      return true;
    },
    [cardPath]
  );

  const remove = React.useCallback(
    (med: string) => writeMeds(cardPath, readMeds(cardPath).filter((m) => !same(m, med))),
    [cardPath]
  );

  const has = React.useCallback(
    (med: string) => (meds ?? []).some((m) => same(m, cleanMed(med))),
    [meds]
  );

  return { meds, add, remove, has };
}

/** The order message with the member's list under it. */
export function orderMessage(base: string, listTitle: string, meds: string[]): string {
  if (meds.length === 0) return base;
  return `${base}\n\n${listTitle}\n${meds.map((m, i) => `${i + 1}. ${m}`).join('\n')}`;
}
