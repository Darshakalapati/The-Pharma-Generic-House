import { Plus_Jakarta_Sans, Noto_Sans_Telugu } from 'next/font/google';

/**
 * The two faces of the public website's look.
 *
 * Plus Jakarta Sans carries every Latin letter. It has no Telugu, so Noto Sans
 * Telugu sits behind it in the font list and the browser reaches for it only
 * when a page actually shows Telugu. The heavier Telugu weights are loaded
 * here because the headings in this look are bold; the lighter set in the root
 * layout stays as it is for the admin panel and the loyalty pages.
 */
export const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
  display: 'swap',
});

export const freshTelugu = Noto_Sans_Telugu({
  subsets: ['telugu'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-fresh-telugu',
  display: 'swap',
});

/** Class names that put both font variables on the public wrapper. */
export const freshFontVars = `${jakarta.variable} ${freshTelugu.variable}`;
