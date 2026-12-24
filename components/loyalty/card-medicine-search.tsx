'use client';

import * as React from 'react';
import { Loader2, MessageCircle, Search } from 'lucide-react';

export interface MedicineSearchStrings {
  title: string;
  placeholder: string;
  onList: string;
  ask: string;
  /** "Hello, this is {name}. Is this available: {item}?" with {name} already filled in. */
  askText: string;
  none: string;
  note: string;
  loading: string;
  failed: string;
}

type Item = { id: string; name: string; category: string };
type Load = 'idle' | 'loading' | 'ready' | 'failed';

const MAX_SHOWN = 6;

const fold = (text: string) => text.toLowerCase().replace(/[^a-z0-9\u0C00-\u0C7F]+/g, ' ').trim();

/**
 * "Check a medicine" on the card: type a medicine or salt name, see whether
 * it is on the shop's list, and ask about it on WhatsApp.
 *
 * Uses the same list as the site's own search (/api/search-index), fetched
 * once, the first time the box is used, and filtered on the phone. "On our
 * list" is not a promise of stock on the day, so the note under the results
 * asks the customer to confirm.
 */
export function CardMedicineSearch({
  whatsapp,
  strings,
}: {
  /** Shop WhatsApp number for wa.me, digits only. */
  whatsapp: string;
  strings: MedicineSearchStrings;
}) {
  const [query, setQuery] = React.useState('');
  const [load, setLoad] = React.useState<Load>('idle');
  const items = React.useRef<{ item: Item; key: string }[]>([]);
  const inputId = React.useId();

  const fetchList = React.useCallback(async () => {
    setLoad('loading');
    try {
      const res = await fetch('/api/search-index');
      if (!res.ok) throw new Error(String(res.status));
      const json = (await res.json()) as { products?: Item[] };
      const seen = new Set<string>();
      items.current = (json.products ?? [])
        .filter((p) => p && typeof p.name === 'string')
        .map((p) => ({ item: p, key: fold(p.name) }))
        .filter(({ key }) => key && !seen.has(key) && !!seen.add(key));
      setLoad(items.current.length > 0 ? 'ready' : 'failed');
    } catch {
      setLoad('failed');
    }
  }, []);

  const q = fold(query);
  const searching = q.length >= 2;

  React.useEffect(() => {
    if (searching && load === 'idle') void fetchList();
  }, [searching, load, fetchList]);

  const matches = React.useMemo(() => {
    if (!searching || load !== 'ready') return [];
    const starts: Item[] = [];
    const contains: Item[] = [];
    for (const { item, key } of items.current) {
      if (key.startsWith(q)) starts.push(item);
      else if (key.includes(q)) contains.push(item);
      if (starts.length >= MAX_SHOWN) break;
    }
    return [...starts, ...contains].slice(0, MAX_SHOWN);
    // `load` is a dependency so results appear as soon as the list arrives.
  }, [q, searching, load]);

  const askLink = (item: string) =>
    `https://wa.me/${whatsapp}?text=${encodeURIComponent(strings.askText.replace('{item}', item))}`;
  const typed = query.trim().slice(0, 80);

  return (
    <div>
      <label htmlFor={inputId} className="eyebrow">
        {strings.title}
      </label>
      <div className="relative mt-2">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden />
        <input
          id={inputId}
          type="search"
          inputMode="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          maxLength={80}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={strings.placeholder}
          className="h-12 w-full rounded-xl border border-line bg-white pl-10 pr-3 text-[1rem] text-ink placeholder:text-ink-muted/70 focus:border-plum focus:outline-none"
        />
      </div>

      {searching && (
        <div className="mt-3" aria-live="polite">
          {load === 'loading' || load === 'idle' ? (
            <p className="flex items-center gap-2 text-[0.9375rem] text-ink-muted">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {strings.loading}
            </p>
          ) : load === 'failed' ? (
            <AskRow text={strings.failed} href={askLink(typed)} ask={strings.ask} />
          ) : matches.length === 0 ? (
            <AskRow text={strings.none} href={askLink(typed)} ask={strings.ask} />
          ) : (
            <>
              <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
                {matches.map((m) => (
                  <li key={m.id} className="flex items-center justify-between gap-3 bg-white px-3.5 py-3">
                    <div className="min-w-0">
                      <p className="break-words text-[0.9375rem] font-medium leading-snug text-ink" lang="en">
                        {m.name}
                      </p>
                      <p className="mt-0.5 text-[0.8125rem] text-teal-deep">{strings.onList}</p>
                    </div>
                    <a
                      href={askLink(m.name)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${strings.ask}: ${m.name}`}
                      className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-line px-3.5 text-[0.875rem] font-medium text-plum active:bg-sand"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden /> {strings.ask}
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[0.8125rem] text-ink-muted">{strings.note}</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function AskRow({ text, href, ask }: { text: string; href: string; ask: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-sand/60 px-4 py-3">
      <p className="min-w-0 flex-1 text-[0.9375rem] leading-relaxed text-ink">{text}</p>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-white px-3.5 text-[0.875rem] font-medium text-plum active:bg-sand"
      >
        <MessageCircle className="h-4 w-4" aria-hidden /> {ask}
      </a>
    </div>
  );
}
