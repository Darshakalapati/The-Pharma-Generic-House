'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Search, X } from 'lucide-react';
import { useT } from './i18n/language-provider';
import { useSearch } from './search-context';
import { useWhatsAppHelper } from './whatsapp-helper';
import { formatSpecialty, cn } from '@/lib/utils';
import type { SearchIndex } from '@/app/api/search-index/route';

interface Hit {
  group: 'products' | 'tests' | 'doctors';
  id: string;
  label: string;
  sub?: string;
  href: string;
}

const MAX_PER_GROUP = 8;

/**
 * Ranks a candidate against the query.
 *
 * Three tiers rather than a fuzzy score: an exact prefix is almost always what
 * someone meant, a word-start match is usually right, and a bare substring is
 * a fallback. Returns 0 for no match so callers can filter on truthiness.
 */
function score(name: string, query: string): number {
  const n = name.toLowerCase();
  if (n.startsWith(query)) return 3;
  if (n.split(/[\s(/,-]+/).some((w) => w.startsWith(query))) return 2;
  if (n.includes(query)) return 1;
  return 0;
}

export function SearchPalette() {
  const { dict } = useT();
  const { isOpen, close } = useSearch();
  const { open: openHelper } = useWhatsAppHelper();
  const router = useRouter();
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  const [index, setIndex] = React.useState<SearchIndex | null>(null);
  const [query, setQuery] = React.useState('');
  const [cursor, setCursor] = React.useState(0);

  // Fetched once, the first time the palette is opened.
  React.useEffect(() => {
    if (!isOpen || index) return;
    let cancelled = false;
    fetch('/api/search-index')
      .then((r) => r.json())
      .then((d: SearchIndex) => {
        if (!cancelled) setIndex(d);
      })
      .catch(() => {
        if (!cancelled) setIndex({ products: [], tests: [], doctors: [] });
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, index]);

  React.useEffect(() => {
    if (isOpen) {
      setQuery('');
      setCursor(0);
      // Focus after the element exists.
      const id = window.setTimeout(() => inputRef.current?.focus(), 20);
      return () => window.clearTimeout(id);
    }
  }, [isOpen]);

  const hits: Hit[] = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !index) return [];
    const take = <T,>(rows: T[], name: (r: T) => string, make: (r: T) => Hit): Hit[] =>
      rows
        .map((r) => ({ r, s: score(name(r), q) }))
        .filter((x) => x.s > 0)
        .sort((a, b) => b.s - a.s || name(a.r).length - name(b.r).length)
        .slice(0, MAX_PER_GROUP)
        .map((x) => make(x.r));

    return [
      ...take(index.products, (p) => p.name, (p) => ({
        group: 'products',
        id: p.id,
        label: p.name,
        // Land on the tab that actually owns the item.
        href:
          p.listing_type === 'directory'
            ? `/products?tab=directory&item=${p.id}`
            : `/products?tab=featured&item=${p.id}`,
      })),
      ...take(index.tests, (t) => t.name, (t) => ({
        group: 'tests', id: t.id, label: t.name, href: `/tests?book=${t.id}`,
      })),
      ...take(index.doctors, (d) => d.name, (d) => ({
        group: 'doctors', id: d.id, label: d.name,
        sub: formatSpecialty(d.specialty, dict), href: `/doctors?book=${d.id}`,
      })),
    ];
  }, [query, index, dict]);

  const go = React.useCallback(
    (hit: Hit) => {
      close();
      router.push(hit.href);
    },
    [close, router]
  );

  React.useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return close();
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setCursor((c) => Math.min(c + 1, Math.max(0, hits.length - 1)));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setCursor((c) => Math.max(0, c - 1));
      } else if (e.key === 'Enter' && hits[cursor]) {
        e.preventDefault();
        go(hits[cursor]);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, hits, cursor, close, go]);

  if (!isOpen) return null;

  const groups: { key: Hit['group']; label: string }[] = [
    { key: 'products', label: dict.search.products },
    { key: 'tests', label: dict.search.tests },
    { key: 'doctors', label: dict.search.doctors },
  ];

  return (
    <>
      <div className="shade" aria-hidden onClick={close} />
      <div className="modal" id="search">
        <div className="sheet" role="dialog" aria-modal="true" aria-label={dict.search.open}>
          <div className="bar">
            <Search className="i" aria-hidden />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setCursor(0);
              }}
              placeholder={dict.search.placeholder}
              aria-label={dict.search.placeholder}
            />
            <button
              type="button"
              className="xbtn"
              style={{ position: 'static' }}
              onClick={close}
              aria-label={dict.search.close}
            >
              <X className="i" aria-hidden />
            </button>
          </div>

          <div className="list">
            {/* Only once the list has arrived: before that, nothing has been
                searched yet, so "no results" would be untrue. */}
            {index && query.trim() && hits.length === 0 && (
              <button
                type="button"
                className="empty"
                onClick={() => {
                  close();
                  openHelper();
                }}
              >
                {dict.search.empty}
              </button>
            )}

            {groups.map((group) => {
              const rows = hits.filter((h) => h.group === group.key);
              if (rows.length === 0) return null;
              return (
                <div key={group.key}>
                  <p className="grp">{group.label}</p>
                  {rows.map((hit) => {
                    const i = hits.indexOf(hit);
                    return (
                      <button
                        key={`${hit.group}-${hit.id}`}
                        type="button"
                        onMouseEnter={() => setCursor(i)}
                        onClick={() => go(hit)}
                        className={cn('hit', i === cursor && 'on')}
                      >
                        <span className="l">{hit.label}</span>
                        {hit.sub && <small>{hit.sub}</small>}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
