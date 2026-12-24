import type { Metadata } from 'next';
import { cardStrings, fill } from '@/lib/loyalty-i18n';
import { getLocale } from '@/lib/i18n';
import { SHOP_PHONE } from '@/lib/constants';
import { CardFinder } from './card-finder';

export const metadata: Metadata = {
  title: { absolute: 'My card · The Pharma Generic House' },
  robots: { index: false, follow: false },
};

/** /card with no token: reopen the card saved on this phone, if any. */
export default function CardIndexPage() {
  const locale = getLocale();
  const s = cardStrings(locale);
  return (
    <CardFinder
      telugu={locale === 'te'}
      strings={{
        title: s.finderTitle,
        body: s.finderBody,
        call: fill(s.finderCall, { phone: SHOP_PHONE }),
        newHere: s.finderNew,
      }}
    />
  );
}
