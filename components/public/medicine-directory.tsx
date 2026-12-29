'use client';

import * as React from 'react';
import {
  Plus,
  Check,
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  type LucideIcon,
} from 'lucide-react';
import { WhatsAppGlyph } from './whatsapp-glyph';
import { ShelfTop } from './shelf-top';
import { CategoryArt } from './category-art';
import { RxSendCard } from './rx-send-card';
import { useT } from './i18n/language-provider';
import { useEnquiryCart } from './enquiry-cart-context';
import { useWhatsAppHelper } from './whatsapp-helper';
import { whatsappLink, cn } from '@/lib/utils';
import { DIRECTORY_CATEGORIES, SHOP_WHATSAPP } from '@/lib/constants';
import type { DirectoryProduct } from '@/lib/types';
import type { Dictionary } from '@/lib/i18n/types';

/** Items on one page. Fifty is a screen or two of cards, not an endless scroll. */
const PAGE_SIZE = 50;
/** Digit-led and symbol-led names collect under one letter. */
const OTHER_KEY = '#';
/** `#` sits last: its names are mostly sizes, counts and codes. */
const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''), OTHER_KEY];
/** The "everything" view. Distinct from no category, which is the landing. */
const ALL = 'all';
/** URL parameters. `dcat` rather than `cat`, which belongs to the shelf. */
const PARAM_CATEGORY = 'dcat';
const PARAM_PAGE = 'p';

type CategoryValue = (typeof DIRECTORY_CATEGORIES)[number]['value'];

function isCategory(value: string | null | undefined): value is CategoryValue {
  return DIRECTORY_CATEGORIES.some((c) => c.value === value);
}

/** A stored view: a category, the all-items view, or null for the landing. */
function toView(value: string | null | undefined): string | null {
  return value === ALL || isCategory(value) ? value! : null;
}

function categoryLabel(value: string, dict: Dictionary): string {
  switch (value) {
    case 'medicine': return dict.directory.medicine;
    case 'herbal': return dict.directory.herbal;
    case 'surgical': return dict.directory.surgical;
    case 'wellness': return dict.directory.wellness;
    case 'general': return dict.directory.general;
    default: return value;
  }
}

function groupKey(name: string): string {
  const first = name.trim().charAt(0).toUpperCase();
  return first >= 'A' && first <= 'Z' ? first : OTHER_KEY;
}

function fill(template: string, params: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m));
}

/** 1 … 4 5 6 … 72 — first, last, and a window around the current page. */
function pageList(current: number, total: number): (number | 'gap')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const out: (number | 'gap')[] = [1];
  const from = Math.max(2, current - 1);
  const to = Math.min(total - 1, current + 1);
  if (from > 2) out.push('gap');
  for (let i = from; i <= to; i++) out.push(i);
  if (to < total - 1) out.push('gap');
  out.push(total);
  return out;
}

/**
 * The salt-name directory: ~4,000 items, browsed by category.
 *
 * It opens on the categories as drawn objects on a shelf, with an "all items"
 * card underneath. Choosing one shows that category's
 * items as cards, fifty to a page, with a letter filter and page controls.
 * Searching works from anywhere and looks across the whole directory (or
 * inside the open category).
 *
 * Everything is in memory and filtered synchronously, so there is no request
 * per keystroke; and because only one page of fifty is ever in the document,
 * none of the earlier machinery for keeping 4,000 rows cheap is needed.
 *
 * The open category and page live in the URL (`?dcat=…&p=…`), so a page can be
 * shared and the browser's Back button steps out of a category instead of
 * leaving the site.
 */
export function MedicineDirectory({
  items,
  initialCategory,
  initialPage = 1,
  initialQuery = '',
  intro,
  tabs,
  onOpenItem,
}: {
  items: DirectoryProduct[];
  initialCategory?: string;
  initialPage?: number;
  /** What was typed into the search field on the home page (?q=). */
  initialQuery?: string;
  /** The page's opening words, shown beside the search field. */
  intro?: React.ReactNode;
  /** The Medicines A–Z / Featured shelf switch, when the page shows one. */
  tabs?: React.ReactNode;
  onOpenItem: (item: DirectoryProduct) => void;
}) {
  const { dict } = useT();
  const { items: cartItems, add } = useEnquiryCart();
  const { open: openHelper } = useWhatsAppHelper();
  const topRef = React.useRef<HTMLDivElement | null>(null);

  const startView = toView(initialCategory);
  const [view, setView] = React.useState<string | null>(startView);
  const [page, setPage] = React.useState(Math.max(1, initialPage));
  const [query, setQuery] = React.useState(initialQuery);
  const [letter, setLetter] = React.useState<string | null>(null);

  React.useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  // A category link followed while already on this page changes the props, not
  // the component, so the view has to follow them.
  React.useEffect(() => {
    setView(startView);
    setPage(Math.max(1, initialPage));
    setLetter(null);
  }, [startView, initialPage]);

  // Back and Forward: the URL is the record of where the visitor was.
  React.useEffect(() => {
    const onPop = () => {
      const params = new URLSearchParams(window.location.search);
      setView(toView(params.get(PARAM_CATEGORY)));
      setPage(Math.max(1, Number(params.get(PARAM_PAGE)) || 1));
      setLetter(null);
      setQuery('');
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  /** Record a view in the URL as a new history entry. */
  const writeUrl = (nextView: string | null, nextPage: number) => {
    const url = new URL(window.location.href);
    url.searchParams.delete('cat');
    url.searchParams.delete('item');
    url.searchParams.delete('q');
    if (nextView) url.searchParams.set(PARAM_CATEGORY, nextView);
    else url.searchParams.delete(PARAM_CATEGORY);
    if (nextView && nextPage > 1) url.searchParams.set(PARAM_PAGE, String(nextPage));
    else url.searchParams.delete(PARAM_PAGE);
    window.history.pushState(null, '', url.toString());
  };

  /** Bring the top of the directory back into view after the list changes. */
  const scrollToTop = () => {
    const node = topRef.current;
    if (!node) return;
    if (node.getBoundingClientRect().top < 0) {
      node.scrollIntoView({ behavior: 'auto', block: 'start' });
    }
  };

  const openView = (next: string | null) => {
    setView(next);
    setPage(1);
    setLetter(null);
    if (next === null) setQuery('');
    writeUrl(next, 1);
    scrollToTop();
  };

  const goToPage = (next: number) => {
    setPage(next);
    writeUrl(view, next);
    scrollToTop();
  };

  /** Sorted once: letters A–Z, then everything else; lowercased for search. */
  const sorted = React.useMemo(
    () =>
      items
        .map((p) => ({ p, lower: p.name.toLowerCase(), key: groupKey(p.name) }))
        .sort((a, b) => {
          const ao = a.key === OTHER_KEY ? 1 : 0;
          const bo = b.key === OTHER_KEY ? 1 : 0;
          return ao - bo || a.p.name.localeCompare(b.p.name);
        }),
    [items]
  );

  const counts = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const p of items) map.set(p.category, (map.get(p.category) ?? 0) + 1);
    return map;
  }, [items]);

  const q = query.trim().toLowerCase();
  const searching = q !== '';
  // Typing on the landing searches everything, so it behaves as the all view.
  const scope = view ?? ALL;
  const browsing = view !== null || searching;

  /** In the category and matching the search, before the letter filter. */
  const matched = React.useMemo(
    () =>
      sorted.filter(
        ({ p, lower }) =>
          (scope === ALL || p.category === scope) && (q === '' || lower.includes(q))
      ),
    [sorted, scope, q]
  );

  const presentLetters = React.useMemo(() => new Set(matched.map((m) => m.key)), [matched]);

  const visible = React.useMemo(
    () => (letter ? matched.filter((m) => m.key === letter) : matched),
    [matched, letter]
  );

  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const start = (safePage - 1) * PAGE_SIZE;
  const pageRows = visible.slice(start, start + PAGE_SIZE);

  const inCart = React.useCallback(
    (id: string) => cartItems.some((i) => i.product_id === id),
    [cartItems]
  );

  const count = (n: number) => fill(dict.directory.count, { n: n.toLocaleString('en-IN') });

  const onQuery = (value: string) => {
    setQuery(value);
    setPage(1);
    setLetter(null);
    // A search that arrived in the address (?q= from the home page) is only
    // the starting point: once the visitor edits it, the address lets go of it.
    const url = new URL(window.location.href);
    if (url.searchParams.has('q')) {
      url.searchParams.delete('q');
      window.history.replaceState(null, '', url.toString());
    }
  };

  const showResults = () => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    topRef.current?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <>
      <ShelfTop
        intro={intro}
        compact={view !== null}
        inputId="med-search"
        label={dict.fresh.saltSearchLabel}
        placeholder={dict.fresh.heroSearchPlaceholder}
        value={query}
        onChange={onQuery}
        onSubmit={showResults}
      />

      {tabs}

      <div ref={topRef} className="med-anchor">
        {!browsing ? (
          /* ── Landing: the categories ─────────────────────────────── */
          <section className="med-landing">
            <div className="wrap">
              <h2 className="h3">{dict.directory.browseHeading}</h2>
              <div className="rack">
                {DIRECTORY_CATEGORIES.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    className="bay"
                    onClick={() => openView(c.value)}
                  >
                    <span className="art" aria-hidden>
                      <span className="art-in">
                        <CategoryArt value={c.value} />
                      </span>
                    </span>
                    <span className="tx">
                      <b>{categoryLabel(c.value, dict)}</b>
                      <span className="bl">{dict.directory.blurbs[c.value]}</span>
                      <span className="ct">
                        {count(counts.get(c.value) ?? 0)}
                        <ArrowRight className="i" aria-hidden />
                      </span>
                    </span>
                  </button>
                ))}
              </div>
              <div className="cats one">
                <CategoryCard
                  icon={LayoutGrid}
                  tone="lilac"
                  title={dict.directory.allItems}
                  blurb={dict.directory.blurbs.all}
                  countLine={count(items.length)}
                  onClick={() => openView(ALL)}
                />
              </div>
              <RxSendCard />
            </div>
          </section>
        ) : (
          /* ── A category, or search results ───────────────────────── */
          <section className="med-list">
            <div className="wrap">
              <div className="med-head">
                <div className="l">
                  <button type="button" className="btn soft sm" onClick={() => openView(null)}>
                    <ArrowLeft className="i" aria-hidden />
                    {dict.directory.back}
                  </button>
                  <h2 className="h3">
                    {scope === ALL ? dict.directory.allItems : categoryLabel(scope, dict)}
                  </h2>
                </div>
                <p className="med-count" aria-live="polite">
                  {visible.length === 0
                    ? count(0)
                    : fill(dict.directory.showing, {
                        from: (start + 1).toLocaleString('en-IN'),
                        to: (start + pageRows.length).toLocaleString('en-IN'),
                        total: visible.length.toLocaleString('en-IN'),
                      })}
                </p>
              </div>

              <div className="fchips">
                {[
                  { value: ALL, label: dict.directory.all },
                  ...DIRECTORY_CATEGORIES.map((c) => ({
                    value: c.value as string,
                    label: categoryLabel(c.value, dict),
                  })),
                ].map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => {
                      if (c.value !== scope || view === null) {
                        setView(c.value);
                        setPage(1);
                        setLetter(null);
                        writeUrl(c.value, 1);
                      }
                    }}
                    aria-pressed={scope === c.value}
                    className={cn('chip', scope === c.value && 'on')}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <div className="lbar" role="group" aria-label={dict.directory.letterJump}>
                <button
                  type="button"
                  onClick={() => {
                    setLetter(null);
                    setPage(1);
                  }}
                  aria-pressed={letter === null}
                  className={cn('all', letter === null && 'on')}
                >
                  {dict.directory.all}
                </button>
                {LETTERS.map((l) => {
                  const has = presentLetters.has(l);
                  const active = letter === l;
                  return (
                    <button
                      key={l}
                      type="button"
                      disabled={!has}
                      onClick={() => {
                        setLetter(active ? null : l);
                        setPage(1);
                      }}
                      aria-pressed={active}
                      aria-label={`${dict.directory.letterJump}: ${l}`}
                      className={cn(active && 'on')}
                    >
                      {l}
                    </button>
                  );
                })}
              </div>

              {pageRows.length === 0 ? (
                <button type="button" className="nomatch" onClick={openHelper}>
                  {dict.directory.empty}
                </button>
              ) : (
                <ul className="items">
                  {pageRows.map(({ p }) => (
                    <ItemCard
                      key={p.id}
                      item={p}
                      dict={dict}
                      showCategory={scope === ALL}
                      added={inCart(p.id)}
                      onOpen={() => onOpenItem(p)}
                      onAdd={() => add({ product_id: p.id, product_name: p.name })}
                    />
                  ))}
                </ul>
              )}

              {pageCount > 1 && (
                <nav
                  className="pager"
                  aria-label={fill(dict.directory.pageOf, { page: safePage, pages: pageCount })}
                >
                  <PageButton
                    disabled={safePage === 1}
                    onClick={() => goToPage(safePage - 1)}
                    label={dict.directory.prev}
                  >
                    <ChevronLeft className="i" aria-hidden />
                    <span className="tx">{dict.directory.prev}</span>
                  </PageButton>
                  {pageList(safePage, pageCount).map((entry, i) =>
                    entry === 'gap' ? (
                      <span key={`gap-${i}`} aria-hidden className="gap">
                        …
                      </span>
                    ) : (
                      <PageButton
                        key={entry}
                        active={entry === safePage}
                        onClick={() => goToPage(entry)}
                        label={fill(dict.directory.pageOf, { page: entry, pages: pageCount })}
                      >
                        {entry}
                      </PageButton>
                    )
                  )}
                  <PageButton
                    disabled={safePage === pageCount}
                    onClick={() => goToPage(safePage + 1)}
                    label={dict.directory.next}
                  >
                    <span className="tx">{dict.directory.next}</span>
                    <ChevronRight className="i" aria-hidden />
                  </PageButton>
                </nav>
              )}
            </div>
          </section>
        )}
      </div>
    </>
  );
}

function CategoryCard({
  icon: Icon,
  tone,
  title,
  blurb,
  countLine,
  onClick,
}: {
  icon: LucideIcon;
  tone: 'mint' | 'lilac';
  title: string;
  blurb: string;
  countLine: string;
  onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} className={cn('cat', tone)}>
      <span className="ico">
        <Icon className="i" aria-hidden />
      </span>
      <span className="tx">
        <b>{title}</b>
        <span className="bl">{blurb}</span>
        <span className="ct">
          {countLine}
          <ArrowRight className="i" aria-hidden />
        </span>
      </span>
    </button>
  );
}

function PageButton({
  children,
  onClick,
  label,
  active = false,
  disabled = false,
}: {
  children: React.ReactNode;
  onClick: () => void;
  label: string;
  active?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-current={active ? 'page' : undefined}
      className={cn(active && 'on')}
    >
      {children}
    </button>
  );
}

const ItemCard = React.memo(function ItemCard({
  item,
  dict,
  showCategory,
  added,
  onOpen,
  onAdd,
}: {
  item: DirectoryProduct;
  dict: Dictionary;
  showCategory: boolean;
  added: boolean;
  onOpen: () => void;
  onAdd: () => void;
}) {
  const ask = whatsappLink(SHOP_WHATSAPP, dict.products.askMessage.replace('{product}', item.name));
  const disabled = !item.in_stock || added;

  return (
    <li className="item">
      <button type="button" className="nm" onClick={onOpen}>
        {/* The second line is reserved only where cards sit side by side and
            have to line up; on a phone it would just be empty space. */}
        <span>{item.name}</span>
      </button>

      <span className="ft">
        {showCategory && <span className="tag">{categoryLabel(item.category, dict)}</span>}
        {!item.in_stock && <span className="oos">{dict.products.outOfStock}</span>}
        <button
          type="button"
          onClick={onAdd}
          disabled={disabled}
          aria-label={
            added ? `${item.name} ${dict.directory.added}` : `${dict.directory.add} ${item.name}`
          }
          className={cn('add', added && 'done')}
        >
          {added ? <Check className="i" aria-hidden /> : <Plus className="i" aria-hidden />}
          {added ? dict.directory.added : dict.directory.add}
        </button>
        <a
          href={ask}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={dict.directory.askAria.replace('{name}', item.name)}
          className="ask"
        >
          <WhatsAppGlyph className="wa" />
        </a>
      </span>
    </li>
  );
});
