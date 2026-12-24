'use client';

import * as React from 'react';
import { MessageCircle, Plus, X } from 'lucide-react';
import { MAX_MEDS, MAX_MED_LENGTH, orderMessage, useMeds } from './meds-store';
import { PRIMARY_BUTTON } from './styles';

/**
 * "Order my medicines": opens WhatsApp to the shop with a ready message.
 * Once the member has saved their regular medicines (see CardMedicines), the
 * message carries the list, so ordering is one tap. The list is kept only on
 * the phone (meds-store).
 */
export function CardOrderButton({
  id,
  cardPath,
  whatsapp,
  label,
  text,
  listTitle,
}: {
  /** Set on one button only: where a home-screen quick action lands. */
  id?: string;
  cardPath: string;
  /** Shop WhatsApp number for wa.me, digits only. */
  whatsapp: string;
  label: string;
  /** "Hello, this is {name}. Please keep my monthly medicines ready…" with the name filled in. */
  text: string;
  /** "My medicines:" — the heading above the list inside the WhatsApp message. */
  listTitle: string;
}) {
  const { meds } = useMeds(cardPath);
  const href = `https://wa.me/${whatsapp}?text=${encodeURIComponent(orderMessage(text, listTitle, meds ?? []))}`;

  return (
    <a id={id} href={href} target="_blank" rel="noopener noreferrer" className={`${PRIMARY_BUTTON} scroll-mt-24`}>
      <MessageCircle className="h-5 w-5" aria-hidden /> {label}
    </a>
  );
}

export interface MedicinesStrings {
  title: string;
  empty: string;
  privacy: string;
  addPlaceholder: string;
  add: string;
  /** "Remove {name}" */
  remove: string;
}

/**
 * "My medicines": the member's own list of regular medicines, typed once and
 * sent with every order. Renders nothing if this browser cannot keep a list.
 */
export function CardMedicines({ cardPath, strings }: { cardPath: string; strings: MedicinesStrings }) {
  const { meds, add, remove } = useMeds(cardPath);
  const [draft, setDraft] = React.useState('');
  const inputId = React.useId();

  if (meds === null) return null;
  const full = meds.length >= MAX_MEDS;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (add(draft)) setDraft('');
  };

  return (
    <div>
      <label htmlFor={inputId} className="block text-[1rem] font-medium text-plum-deep">
        {strings.title}
        {meds.length > 0 && <span className="font-normal text-plum"> · {meds.length}</span>}
      </label>

      {meds.length === 0 ? (
        <p className="mt-1 text-[0.875rem] leading-relaxed text-plum">{strings.empty}</p>
      ) : (
        <ul className="mt-2 divide-y divide-plum-deep/10 overflow-hidden rounded-xl border border-plum-deep/15 bg-bg">
          {meds.map((med) => (
            <li key={med} className="flex items-center justify-between gap-2 pl-3.5">
              <span className="min-w-0 break-words py-2.5 text-[0.9375rem] leading-snug text-plum-deep">{med}</span>
              <button
                type="button"
                onClick={() => remove(med)}
                aria-label={strings.remove.replace('{name}', med)}
                className="grid h-11 w-11 shrink-0 place-items-center text-plum active:bg-plum-deep/10"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      {!full && (
        <form onSubmit={submit} className="mt-3 flex gap-2">
          <input
            id={inputId}
            type="text"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
            maxLength={MAX_MED_LENGTH}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={strings.addPlaceholder}
            className="h-12 min-w-0 flex-1 rounded-xl border border-plum-deep/25 bg-bg px-3.5 text-[1rem] text-plum-deep placeholder:text-plum/60 focus:border-plum focus:outline-none"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            className="inline-flex h-12 shrink-0 items-center gap-1 rounded-xl bg-plum px-4 text-[0.9375rem] font-medium text-bg active:bg-plum-deep disabled:opacity-40"
          >
            <Plus className="h-4 w-4" aria-hidden /> {strings.add}
          </button>
        </form>
      )}
      <p className="mt-2 text-[0.8125rem] text-plum">{strings.privacy}</p>
    </div>
  );
}
