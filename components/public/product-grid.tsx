'use client';

import * as React from 'react';
import { Search, Plus, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useT } from './i18n/language-provider';
import dynamic from 'next/dynamic';

/**
 * Only reachable by tapping a card, and it already rendered nothing until
 * then — so it loads on first open rather than with the grid.
 */
const ProductQuickView = dynamic(
  () => import('./product-quick-view').then((m) => m.ProductQuickView),
  { ssr: false, loading: () => null }
);
import { PRODUCT_CATEGORIES } from '@/lib/constants';
import { useEnquiryCart } from './enquiry-cart-context';
import { StaggerGrid, StaggerGridItem } from '@/components/public/motion/scroll-reveal';
import { OwnBrandBadge } from './own-brand-badge';
import type { Product } from '@/lib/types';
import type { Dictionary } from '@/lib/i18n/types';

/** UI label for a product category. Product names themselves never translate. */
function productCategoryLabel(value: string, dict: Dictionary): string {
  if (value === 'all') return dict.products.all;
  if (value === 'general') return dict.products.general;
  if (value === 'pharma') return dict.products.pharma;
  if (value === 'ayurvedic') return dict.products.ayurvedic;
  if (value === 'cosmetic') return dict.products.cosmetic;
  return value;
}

const FILTERS = [
  { value: 'all', label: 'All Products' },
  ...PRODUCT_CATEGORIES.map((c) => ({ value: c.value, label: c.label })),
];

export function ProductGrid({
  products,
  initialCategory = 'all',
  openItemId,
}: {
  products: Product[];
  initialCategory?: string;
  /** From /products?item=<id> — opens the quick-view and scrolls the card in. */
  openItemId?: string;
}) {
  const { dict } = useT();
  /** Filter chips are UI, so they translate; product names never do. */
  const catLabel = (value: string) => productCategoryLabel(value, dict);
  const [quickView, setQuickView] = React.useState<Product | null>(null);

  React.useEffect(() => {
    if (!openItemId) return;
    const match = products.find((p) => p.id === openItemId);
    if (!match) return;
    setQuickView(match);
    // Bring the matching card into view behind the drawer.
    document
      .getElementById(`product-${match.id}`)
      ?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [openItemId, products]);
  const [category, setCategory] = React.useState<string>(initialCategory);
  const [query, setQuery] = React.useState('');
  const { items, add } = useEnquiryCart();

  const filtered = products.filter((p) => {
    if (category !== 'all' && p.category !== category) return false;
    if (query) {
      const q = query.toLowerCase();
      if (!p.name.toLowerCase().includes(q) && !(p.description ?? '').toLowerCase().includes(q))
        return false;
    }
    return true;
  });

  const inCart = (id: string) => items.some((i) => i.product_id === id);

  return (
    <div>
      {/* Filter row */}
      <div className="border-b border-line">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between pb-1">
          {/* Tab-style filters */}
          <div className="-mx-1 px-1 overflow-x-auto">
            <ul className="flex items-stretch gap-1">
              {FILTERS.map((f) => {
                const active = category === f.value;
                return (
                  <li key={f.value} className="shrink-0">
                    <button
                      onClick={() => setCategory(f.value)}
                      className={cn(
                        'inline-flex items-center px-4 py-3 text-[0.9375rem] font-medium transition-colors',
                        'border-b-2 -mb-px',
                        active
                          ? 'text-plum border-plum'
                          : 'text-ink-muted border-transparent hover:text-ink'
                      )}
                    >
                      {catLabel(f.value)}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Search input */}
          <div className="relative lg:w-72 max-w-full pb-3 lg:pb-0">
            <Search
              aria-hidden
              className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-faint pointer-events-none"
            />
            <input
              type="search"
              placeholder={dict.products.searchPlaceholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="input-field pl-9 h-10"
            />
          </div>
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="py-24 text-center text-ink-muted">
          <p>No products match. Try another category, or message us on WhatsApp.</p>
        </div>
      ) : (
        <StaggerGrid inherit className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5" stagger={0.06}>
          {filtered.map((p) => (
            <StaggerGridItem key={p.id} className="h-full">
            <ProductCard
              product={p}
              added={inCart(p.id)}
              onAdd={() => add({ product_id: p.id, product_name: p.name })}
              onOpen={() => setQuickView(p)}
            />
            </StaggerGridItem>
          ))}
        </StaggerGrid>
      )}

      {quickView && (
        <ProductQuickView product={quickView} onClose={() => setQuickView(null)} />
      )}
    </div>
  );
}

function ProductCard({
  product,
  added,
  onAdd,
  onOpen,
}: {
  product: Product;
  added: boolean;
  onOpen: () => void;
  onAdd: () => void;
}) {
  const { dict } = useT();
  const cat = PRODUCT_CATEGORIES.find((c) => c.value === product.category);
  const catName = cat ? productCategoryLabel(cat.value, dict) : null;

  // Disable the button when:
  //  - the product is out of stock, or
  //  - the product is already in the cart (one-shot add; removal happens
  //    from inside the slide-over cart panel).
  // `disabled` on a <button> prevents the browser from firing onClick at all,
  // so rapid clicks can never re-trigger `add` after the first one lands.
  const isDisabled = !product.in_stock || added;

  return (
    <article
      id={`product-${product.id}`}
      className="card-soft tap-settle overflow-hidden flex flex-col h-full scroll-mt-28"
    >
      {/* Image and name both open the quick-view. */}
      <button
        type="button"
        onClick={onOpen}
        aria-label={product.name}
        className="relative aspect-square bg-sand overflow-hidden text-left"
      >
        {product.image_url ? (
          // Use plain img to allow any external host (picsum, supabase-stored uploads, unsplash)
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 ease-smooth hover:scale-[1.04]"
          />
        ) : (
          // No photo yet: the shop's mark, quietly, rather than the words
          // "No image" on a grey square.
          <div className="h-full w-full grid place-items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="" className="h-20 w-auto opacity-25" />
          </div>
        )}
      </button>
      <div className="p-4 flex flex-col flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="eyebrow eyebrow--teal text-[0.7rem]">
            {catName ?? product.category}
          </span>
          {/* Stock state lives beside the category, never over the photo. */}
          {!product.in_stock && (
            <span className="inline-flex items-center rounded-md border border-line bg-sand px-2 py-0.5 text-[0.7rem] font-medium text-ink-muted">
              {dict.products.outOfStock}
            </span>
          )}
        </div>
        {/* Sits above the name, and only exists when the flag is set — a
            plain product keeps its original spacing exactly. */}
        {product.is_own_brand && (
          <span className="mt-2 block">
            <OwnBrandBadge dict={dict} />
          </span>
        )}
        <h3
          className={cn(
            'font-serif font-medium text-[1.0625rem] leading-snug tracking-[-0.005em]',
            product.is_own_brand ? 'mt-1' : 'mt-2'
          )}
        >
          <button type="button" onClick={onOpen} className="text-left hover:text-plum transition-colors">
            {product.name}
          </button>
        </h3>
        {product.description && (
          <p className="mt-1.5 text-[0.85rem] text-ink-muted leading-snug line-clamp-2">
            {product.description}
          </p>
        )}
        <button
          type="button"
          onClick={onAdd}
          disabled={isDisabled}
          aria-disabled={isDisabled}
          aria-label={
            added
              ? `${product.name} is in your enquiry`
              : `Add ${product.name} to enquiry`
          }
          className={cn(
            'mt-4 inline-flex items-center gap-1.5 self-start rounded-md px-2.5 min-h-[44px] md:min-h-0 py-1.5 -ml-2.5 text-[0.875rem] font-medium transition-colors',
            added
              // "Added" — confirmed positive state, intentionally non-clickable.
              ? 'text-teal-deep bg-teal-tint cursor-not-allowed'
              // Default — clickable plum link with tint hover, dimmed if out of stock.
              : 'text-plum hover:bg-plum-tint disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent'
          )}
        >
          {added ? (
            <>
              <Check className="h-3.5 w-3.5" /> {dict.cart.added}
            </>
          ) : (
            <>
              <Plus className="h-3.5 w-3.5" /> {dict.cart.addToEnquiry}
            </>
          )}
        </button>
      </div>
    </article>
  );
}
