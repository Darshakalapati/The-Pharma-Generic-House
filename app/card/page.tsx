import type { Metadata } from 'next';
import { CardFinder } from './card-finder';

export const metadata: Metadata = {
  title: { absolute: 'My card · The Pharma Generic House' },
  robots: { index: false, follow: false },
};

/** /card with no token: reopen the card saved on this phone, if any. */
export default function CardIndexPage() {
  return <CardFinder />;
}
