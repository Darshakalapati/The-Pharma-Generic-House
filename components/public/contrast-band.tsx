import { Rise } from '@/components/public/motion/scroll-reveal';
import { resolveContrast } from '@/lib/contrast';
import type { Dictionary, Locale } from '@/lib/i18n/types';
import type { ShopSettings } from '@/lib/types';

/**
 * The home page's highlight line: a quiet first line, then the one that matters.
 * The wording comes from the admin panel; with nothing set there, the built-in
 * lines show. An emptied main line switches the whole section off.
 */
export function ContrastBand({
  dict,
  locale,
  settings,
}: {
  dict: Dictionary;
  locale: Locale;
  settings: ShopSettings;
}) {
  const { line1, line2 } = resolveContrast(dict, locale, settings);

  if (!line2) return null;

  return (
    <Rise as="section" id="contrast" className="s-contrast">
      <div className="wrap">
        {line1 && <p className="lead">{line1}</p>}
        <p className="h2">{line2}</p>
      </div>
    </Rise>
  );
}
