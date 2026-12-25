'use client';

import * as React from 'react';
import { X, Plus, Check } from 'lucide-react';
import { WhatsAppGlyph } from './whatsapp-glyph';
import { useT } from './i18n/language-provider';
import { useEnquiryCart } from './enquiry-cart-context';
import { OwnBrandBadge } from './own-brand-badge';
import { whatsappLink, cn } from '@/lib/utils';
import { SHOP_WHATSAPP } from '@/lib/constants';
import type { Product } from '@/lib/types';

/**
 * Full product detail without leaving the grid.
 *
 * A drawer on desktop and a sheet on phones — either way the list stays
 * mounted behind it, so closing returns the visitor exactly where they were
 * rather than to the top of a re-rendered page.
 */
export function ProductQuickView({
  product,
  onClose,
}: {
  product: Product | null;
  onClose: () => void;
}) {
  const { dict } = useT();
  const { items, add } = useEnquiryCart();

  React.useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [product, onClose]);

  if (!product) return null;

  const added = items.some((i) => i.product_id === product.id);
  // A shelf product carries one of the four shelf names; a row from the
  // medicine directory carries one of the five directory names.
  const LABELS: Record<string, string> = {
    general: product.listing_type === 'directory' ? dict.directory.general : dict.products.general,
    pharma: dict.products.pharma,
    ayurvedic: dict.products.ayurvedic,
    cosmetic: dict.products.cosmetic,
    medicine: dict.directory.medicine,
    herbal: dict.directory.herbal,
    surgical: dict.directory.surgical,
    wellness: dict.directory.wellness,
  };
  const catLabel = LABELS[product.category] ?? '';

  const askHref = whatsappLink(
    SHOP_WHATSAPP,
    dict.products.askMessage.replace('{product}', product.name)
  );

  return (
    <>
      <div className="shade" aria-hidden onClick={onClose} />
      <div className="modal" id="quick">
        <div className="sheet" role="dialog" aria-modal="true" aria-label={product.name}>
          <button
            type="button"
            className="xbtn"
            onClick={onClose}
            aria-label={dict.products.quickViewClose}
          >
            <X className="i" aria-hidden />
          </button>

          {/* Directory rows carry no image, so the frame is left out and the
              sheet opens straight onto the name and the actions. */}
          {product.image_url && (
            <div className="ph">
              <img src={product.image_url} alt={product.name} decoding="async" />
            </div>
          )}

          {catLabel && <p className="kick">{catLabel}</p>}
          {product.is_own_brand && <OwnBrandBadge dict={dict} />}
          <h2>{product.name}</h2>

          <p className={cn('stock', !product.in_stock && 'out')}>
            <span className={cn('open', !product.in_stock && 'shut')}>
              <i aria-hidden />
            </span>
            {product.in_stock ? dict.products.inStock : dict.products.outOfStockLong}
          </p>

          {product.description && <p className="ds">{product.description}</p>}

          <div className="do">
            <button
              type="button"
              className={cn('btn teal', added && 'done')}
              disabled={!product.in_stock || added}
              onClick={() => add({ product_id: product.id, product_name: product.name })}
            >
              {added ? <Check className="i" aria-hidden /> : <Plus className="i" aria-hidden />}
              {added ? dict.cart.added : dict.cart.addToEnquiry}
            </button>
            <a className="btn soft" href={askHref} target="_blank" rel="noopener noreferrer">
              <WhatsAppGlyph className="wa" />
              {dict.products.askOnWhatsapp}
            </a>
          </div>
        </div>
      </div>
    </>
  );
}
