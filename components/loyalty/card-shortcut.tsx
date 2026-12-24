'use client';

import * as React from 'react';

const TARGETS: Record<string, string> = { order: 'card-order', call: 'card-call' };

/**
 * Lands a home-screen quick action. On Android, pressing and holding the
 * card's icon offers "Order medicines" and "Call the shop"; those open the
 * card with ?do=order or ?do=call. This brings that button into view and
 * marks it for a moment, so the action is one tap away. It never opens
 * WhatsApp or the dialler by itself: phones block that without a tap.
 */
export function CardShortcut() {
  React.useEffect(() => {
    let params: URLSearchParams;
    try {
      params = new URLSearchParams(window.location.search);
    } catch {
      return;
    }
    const id = TARGETS[params.get('do') ?? ''];
    if (!id) return;

    params.delete('do');
    const rest = params.toString();
    window.history.replaceState(null, '', window.location.pathname + (rest ? `?${rest}` : ''));

    const el = document.getElementById(id);
    if (!el) return;
    const timers: number[] = [];
    timers.push(
      window.setTimeout(() => {
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        el.classList.add('card-shortcut-target');
        timers.push(window.setTimeout(() => el.classList.remove('card-shortcut-target'), 4000));
      }, 350)
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, []);

  return null;
}
