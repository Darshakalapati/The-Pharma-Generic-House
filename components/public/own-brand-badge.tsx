import type { Dictionary } from '@/lib/i18n/types';

/** The quiet "Our own brand" line above a product's name. */
export function OwnBrandBadge({ dict }: { dict: Dictionary }) {
  return <span className="ownbrand">{dict.products.ownBrand}</span>;
}
