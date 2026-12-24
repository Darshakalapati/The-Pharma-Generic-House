'use client';

import * as React from 'react';
import {
  Search,
  Plus,
  Check,
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pill,
  Leaf,
  Bandage,
  Sparkles,
  ShoppingBasket,
  LayoutGrid,
  type LucideIcon,
} from 'lucide-react';
import { WhatsAppGlyph } from './whatsapp-glyph';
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

const CATEGORY_ICON: Record<CategoryValue, LucideIcon> = {
  medicine: Pill,
  herbal: Leaf,
  surgical: Bandage,
  wellness: Sparkles,
  general: ShoppingBasket,
};

/** Alternating tints, so six cards do not read as one block. */
const CATEGORY_TONE: Record<CategoryValue, 'plum' | 'teal'> = {
  medicine: 'plum',
  herbal: 'teal',
  surgical: 'plum',
  wellness: 'teal',
  general: 'plum',
};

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
 * It opens on the categories as cards. Choosing one shows that category's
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
  onOpenItem,
}: {
  items: DirectoryProduct[];
  /** A category, "all", or anything else for the landing. */
  initialCategory?: string;
  initialPage?: number;
  /** Hands the item to the shared quick-view, which copes with no image. */
  onOpenItem: (item: DirectoryProduct) => void;
}) {
  const { dict } = useT();
  const { items: cartItems, add } = useEnquiryCart();
  const { open: openHelper } = useWhatsAppHelper();
  const topRef = React.useRef<HTMLDivElement | null>(null);

  const startView = toView(initialCategory);
  const [view, setView] = React.useState<string | null>(startView);
  const [page, setPage] = React.useState(Math.max(1, initialPage));
  const [query, setQuery] = React.useState('');
  const [letter, setLetter] = React.useState<string | null>(null);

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

  return (
    <div ref={topRef} className="scroll-mt-28">
      {/* Search — always there, whichever view is open. */}
      <div className="relative">
        <Search
          aria-hidden
          className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-faint"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
            setLetter(null);
          }}
          placeholder={dict.directory.searchPlaceholder}
          aria-label={dict.directory.searchPlaceholder}
          className="input-field h-14 pl-12 text-[1.0625rem]"
        />
      </div>

      {!browsing ? (
        /* ── Landing: the categories ─────────────────────────────── */
        <div className="mt-8">
          <h2 className="eyebrow">{dict.directory.browseHeading}</h2>
          <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {DIRECTORY_CATEGORIES.map((c) => (
              <li key={c.value}>
                <CategoryCard
                  icon={CATEGORY_ICON[c.value]}
                  tone={CATEGORY_TONE[c.value]}
                  title={categoryLabel(c.value, dict)}
                  blurb={dict.directory.blurbs[c.value]}
                  countLine={count(counts.get(c.value) ?? 0)}
                  onClick={() => openView(c.value)}
                />
              </li>
            ))}
            <li>
              <CategoryCard
                icon={LayoutGrid}
                tone="teal"
                title={dict.directory.allItems}
                blurb={dict.directory.blurbs.all}
                countLine={count(items.length)}
                onClick={() => openView(ALL)}
              />
            </li>
          </ul>
        </div>
      ) : (
        /* ── A category, or search results ───────────────────────── */
        <div className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <button
              type="button"
              onClick={() => openView(null)}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-bg-elevated px-4 text-[0.875rem] font-medium text-plum transition-colors hover:border-plum"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden />
              {dict.directory.back}
            </button>
            <p className="text-[0.875rem] text-ink-muted tabular-nums" aria-live="polite">
              {visible.length === 0
                ? count(0)
                : fill(dict.directory.showing, {
                    from: (start + 1).toLocaleString('en-IN'),
                    to: (start + pageRows.length).toLocaleString('en-IN'),
                    total: visible.length.toLocaleString('en-IN'),
                  })}
            </p>
          </div>

          <h2 className="mt-5 font-serif font-medium text-[1.75rem] leading-tight tracking-[-0.01em] text-ink">
            {scope === ALL ? dict.directory.allItems : categoryLabel(scope, dict)}
          </h2>

          {/* Switch category without going back. */}
          <div className="mt-4 -mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
            <div className="flex w-max gap-2 sm:w-auto sm:flex-wrap">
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
                  className={cn(
                    'shrink-0 rounded-full border px-3.5 py-1.5 text-[0.875rem] font-medium transition-colors',
                    scope === c.value
                      ? 'border-plum bg-plum text-white'
                      : 'border-line text-ink-muted hover:border-plum hover:text-plum'
                  )}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* Letter filter */}
          <div
            className="mt-3 -mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0"
            role="group"
            aria-label={dict.directory.letterJump}
          >
            <div className="flex w-max gap-1">
              <button
                type="button"
                onClick={() => {
                  setLetter(null);
                  setPage(1);
                }}
                aria-pressed={letter === null}
                className={cn(
                  'grid h-8 shrink-0 place-items-center rounded-md px-2.5 text-[0.8125rem] font-medium transition-colors',
                  letter === null ? 'bg-plum-tint text-plum' : 'text-ink-muted hover:bg-plum-tint hover:text-plum'
                )}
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
                    className={cn(
                      'grid h-8 w-8 shrink-0 place-items-center rounded-md text-[0.8125rem] font-medium tabular-nums transition-colors',
                      active
                        ? 'bg-plum text-white'
                        : has
                          ? 'text-ink-muted hover:bg-plum-tint hover:text-plum'
                          : 'text-ink-faint/40 cursor-default'
                    )}
                  >
                    {l}
                  </button>
                );
              })}
            </div>
          </div>

          {pageRows.length === 0 ? (
            <button
              type="button"
              onClick={openHelper}
              className="mt-6 w-full rounded-xl border border-line bg-bg-elevated px-5 py-8 text-center text-[0.9375rem] font-medium text-plum hover:border-plum"
            >
              {dict.directory.empty}
            </button>
          ) : (
            <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
              className="mt-8 flex flex-wrap items-center justify-center gap-1.5"
              aria-label={fill(dict.directory.pageOf, { page: safePage, pages: pageCount })}
            >
              <PageButton
                disabled={safePage === 1}
                onClick={() => goToPage(safePage - 1)}
                label={dict.directory.prev}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden />
                <span className="hidden sm:inline">{dict.directory.prev}</span>
              </PageButton>
              {pageList(safePage, pageCount).map((entry, i) =>
                entry === 'gap' ? (
                  <span key={`gap-${i}`} aria-hidden className="px-1 text-ink-faint">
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
                <span className="hidden sm:inline">{dict.directory.next}</span>
                <ChevronRight className="h-4 w-4" aria-hidden />
              </PageButton>
            </nav>
          )}
        </div>
      )}
    </div>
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
  tone: 'plum' | 'teal';
  title: string;
  blurb: string;
  countLine: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="card-soft group flex h-full w-full items-start gap-4 p-5 text-left transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-plum hover:shadow-soft focus-visible:border-plum"
    >
      <span
        className={cn(
          'grid h-14 w-14 shrink-0 place-items-center rounded-full',
          tone === 'plum' ? 'bg-plum-tint text-plum' : 'bg-teal-tint text-teal-deep'
        )}
      >
        <Icon className="h-6 w-6" strokeWidth={1.6} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-serif font-medium text-[1.25rem] leading-tight tracking-[-0.01em] text-ink">
          {title}
        </span>
        <span className="mt-1.5 block text-[0.9375rem] leading-[1.5] text-ink-muted">{blurb}</span>
        <span className="mt-3 flex items-center justify-between gap-3">
          <span className="text-[0.8125rem] font-medium tabular-nums text-teal-deep">
            {countLine}
          </span>
          <ArrowRight
            className="h-4 w-4 text-plum transition-transform group-hover:translate-x-1"
            aria-hidden
          />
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
      className={cn(
        'inline-flex h-10 min-w-10 items-center justify-center gap-1 rounded-md border px-3 text-[0.875rem] font-medium tabular-nums transition-colors',
        active
          ? 'border-plum bg-plum text-white'
          : 'border-line bg-bg-elevated text-ink-muted hover:border-plum hover:text-plum',
        disabled && 'opacity-40 pointer-events-none'
      )}
    >
      {children}
    </button>
  );
}

/** One item, as a card. Memoised: a keystroke re-renders the page of fifty. */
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
  /** Only in the all-items view; inside a category it would repeat the title. */
  showCategory: boolean;
  added: boolean;
  onOpen: () => void;
  onAdd: () => void;
}) {
  const ask = whatsappLink(SHOP_WHATSAPP, dict.products.askMessage.replace('{product}', item.name));
  const disabled = !item.in_stock || added;

  return (
    <li className="flex h-full flex-col rounded-xl border border-line bg-bg-elevated p-3.5 transition-colors hover:border-plum/50 sm:p-4">
      <button
        type="button"
        onClick={onOpen}
        className="block w-full flex-1 text-left text-[0.9375rem] font-medium leading-[1.45] text-ink transition-colors hover:text-plum"
      >
        {/* The second line is reserved only where cards sit side by side and
            have to line up; on a phone it would just be empty space. */}
        <span className="line-clamp-2 sm:min-h-[2.9em]">{item.name}</span>
      </button>

      <div className="mt-2.5 flex items-center gap-2 border-t border-line pt-2 sm:mt-3 sm:pt-3">
        {showCategory && (
          <span className="rounded-full border border-line px-2 py-0.5 text-[0.6875rem] text-ink-muted">
            {categoryLabel(item.category, dict)}
          </span>
        )}
        {!item.in_stock && (
          <span className="text-[0.75rem] text-ink-faint">{dict.products.outOfStock}</span>
        )}
        <button
          type="button"
          onClick={onAdd}
          disabled={disabled}
          aria-label={
            added ? `${item.name} ${dict.directory.added}` : `${dict.directory.add} ${item.name}`
          }
          className={cn(
            'ml-auto inline-flex h-9 shrink-0 items-center gap-1 rounded-md px-2.5 text-[0.8125rem] font-medium transition-colors',
            added
              ? 'bg-teal-tint text-teal-deep cursor-not-allowed'
              : 'text-plum hover:bg-plum-tint disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent'
          )}
        >
          {added ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          {added ? dict.directory.added : dict.directory.add}
        </button>
        <a
          href={ask}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={dict.directory.askAria.replace('{name}', item.name)}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-md text-teal-deep hover:bg-teal-tint"
        >
          <WhatsAppGlyph className="h-4 w-4" />
        </a>
      </div>
    </li>
  );
});
