import { NextResponse } from 'next/server';

/**
 * Per-card web app manifest, so "Add to Home screen" on Android opens this
 * customer's own card rather than the home page. iPhones use the page's
 * apple-web-app tags and the address it was added from instead.
 */
export function GET(_req: Request, { params }: { params: { token: string } }) {
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(params.token)) {
    return new NextResponse('Not found', { status: 404 });
  }
  const start = `/card/${params.token}`;
  return NextResponse.json(
    {
      name: 'The Pharma Generic House — My card',
      short_name: 'PGH Card',
      id: start,
      start_url: start,
      // All cards, not just this one: switching to a family member's card
      // stays inside the installed app.
      scope: '/card/',
      display: 'standalone',
      // Android: press and hold the card's icon for these. Each opens the
      // card with that button brought into view (components/loyalty/card-shortcut).
      shortcuts: [
        {
          name: 'Order my medicines',
          short_name: 'Order',
          url: `${start}?do=order`,
          icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }],
        },
        {
          name: 'Call the shop',
          short_name: 'Call',
          url: `${start}?do=call`,
          icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }],
        },
      ],
      background_color: '#FAF6F0',
      theme_color: '#FAF6F0',
      icons: [
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      ],
    },
    {
      headers: {
        'Content-Type': 'application/manifest+json',
        'Cache-Control': 'public, max-age=3600',
      },
    }
  );
}
