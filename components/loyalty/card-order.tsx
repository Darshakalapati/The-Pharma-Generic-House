'use client';

import * as React from 'react';
import { MessageCircle, Plus, X } from 'lucide-react';
import { MAX_MEDS, MAX_MED_LENGTH, orderMessage, useMeds } from './meds-store';

export interface OrderStrings {
  button: string;
  hint: string;
  /** "Hello, this is {name}. Please keep my monthly medicines ready…" with the name filled in. */
  text: string;
  medsTitle: string;
  medsEmpty: string;
  medsPrivacy: string;
  medsAddPlaceholder: string;
  medsAdd: string;
  /** "Remove {name}" */
  medsRemove: string;
  /** "My medicines:" — the heading above the list inside the WhatsApp message. */
  medsInOrder: string;
}

/**
 * "Order my medicines" and the member's own medicines list.
 *
 * The button opens WhatsApp to the shop with a ready message. Once the
 * member has added their regular medicines, the message carries the list, so
 * ordering is one tap. The list is kept only on the phone (see meds-store).
 */
export function CardOrder({
  cardPath,
  whatsapp,
  strings,
}: {
  cardPath: string;
  /** Shop WhatsApp number for wa.me, digits only. */
  whatsapp: string;
  strings: OrderStrings;
}) {
  const { meds, add, remove } = useMeds(cardPath);
  const [draft, setDraft] = React.useState('');
  const inputId = React.useId();
  const list = meds ?? [];
  const full = list.length >= MAX_MEDS;

  const href = `https://wa.me/${whatsapp}?text=${encodeURIComponent(
    orderMessage(strings.text, strings.medsInOrder, list)
  )}`;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (add(draft)) setDraft('');
  };

  return (
    <div>
      <a
        id="card-order"
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-12 w-full scroll-mt-24 items-center justify-center gap-2 rounded-xl bg-[#1F7A4D] px-4 py-2.5 text-[0.9375rem] font-medium text-white active:opacity-90"
      >
        <MessageCircle className="h-4 w-4" aria-hidden /> {strings.button}
      </a>
      <p className="mt-2 text-[0.8125rem] leading-relaxed text-ink-muted">{strings.hint}</p>

      {meds !== null && (
        <div className="mt-4 rounded-xl bg-sand/50 p-4">
          <label htmlFor={inputId} className="block text-[0.9375rem] font-medium text-ink">
            {strings.medsTitle}
            {list.length > 0 && <span className="font-normal text-ink-muted"> · {list.length}</span>}
          </label>

          {list.length === 0 ? (
            <p className="mt-1 text-[0.875rem] leading-relaxed text-ink-muted">{strings.medsEmpty}</p>
          ) : (
            <ul className="mt-2 divide-y divide-line overflow-hidden rounded-lg border border-line bg-white">
              {list.map((med) => (
                <li key={med} className="flex items-center justify-between gap-2 pl-3.5">
                  <span className="min-w-0 break-words py-2.5 text-[0.9375rem] leading-snug text-ink">{med}</span>
                  <button
                    type="button"
                    onClick={() => remove(med)}
                    aria-label={strings.medsRemove.replace('{name}', med)}
                    className="grid h-11 w-11 shrink-0 place-items-center text-ink-muted active:bg-sand"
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
                placeholder={strings.medsAddPlaceholder}
                className="h-11 min-w-0 flex-1 rounded-lg border border-line bg-white px-3 text-[1rem] text-ink placeholder:text-ink-muted/70 focus:border-plum focus:outline-none"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                className="inline-flex h-11 shrink-0 items-center gap-1 rounded-lg bg-plum px-3.5 text-[0.875rem] font-medium text-bg active:bg-plum-deep disabled:opacity-40"
              >
                <Plus className="h-4 w-4" aria-hidden /> {strings.medsAdd}
              </button>
            </form>
          )}
          <p className="mt-2 text-[0.8125rem] text-ink-muted">{strings.medsPrivacy}</p>
        </div>
      )}
    </div>
  );
}
