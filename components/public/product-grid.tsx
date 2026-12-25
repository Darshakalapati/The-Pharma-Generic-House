'use client';

import * as React from 'react';
import { Plus, Check } from 'lucide-react';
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
import { ShelfTop } from './shelf-top';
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
  intro,
  tabs,
}: {
  products: Product[];
  initialCategory?: string;
  openItemId?: string;
  /** The page's opening words, shown beside the search field. */
  intro?: React.ReactNode;
  /** The Medicines A–Z / Featured shelf switch. */
  tabs?: React.ReactNode;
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
    <>
      <ShelfTop
        intro={intro}
        inputId="shelf-search"
        label={dict.products.tabFeatured}
        placeholder={dict.products.searchPlaceholder}
        value={query}
        onChange={setQuery}
      />

      {tabs}

      <section className="med-list">
        <div className="wrap">
          <div className="fchips">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => setCategory(f.value)}
                aria-pressed={category === f.value}
                className={cn('chip', category === f.value && 'on')}
              >
                {catLabel(f.value)}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <p className="noshelf">{dict.fresh.noShelfMatch}</p>
          ) : (
            <div className="pcards">
              {filtered.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  added={inCart(p.id)}
                  onAdd={() => add({ product_id: p.id, product_name: p.name })}
                  onOpen={() => setQuickView(p)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {quickView && (
        <ProductQuickView product={quickView} onClose={() => setQuickView(null)} />
      )}
    </>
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

  const isDisabled = !product.in_stock || added;

  return (
    <article id={`product-${product.id}`} className="pcard">
      {/* Picture and name both open the product pop-up. */}
      <button type="button" className="ph" onClick={onOpen} aria-label={product.name}>
        {product.image_url ? (
          <img src={product.image_url} alt={product.name} loading="lazy" decoding="async" />
        ) : (
          <img className="mark" src="/logo.png" alt="" />
        )}
      </button>
      <div className="bd">
        <p className="lb">
          <span>{catName ?? product.category}</span>
          {!product.in_stock && <span className="oos">{dict.products.outOfStock}</span>}
        </p>
        {/* Only exists when the flag is set. */}
        {product.is_own_brand && <OwnBrandBadge dict={dict} />}
        <h3>
          <button type="button" onClick={onOpen}>
            {product.name}
          </button>
        </h3>
        {product.description && <p className="ds">{product.description}</p>}
        <button
          type="button"
          onClick={onAdd}
          disabled={isDisabled}
          aria-disabled={isDisabled}
          aria-label={
            added ? `${product.name} is in your enquiry` : `Add ${product.name} to enquiry`
          }
          className={cn('add', added && 'done')}
        >
          {added ? <Check className="i" aria-hidden /> : <Plus className="i" aria-hidden />}
          {added ? dict.cart.added : dict.cart.addToEnquiry}
        </button>
      </div>
    </article>
  );
}
