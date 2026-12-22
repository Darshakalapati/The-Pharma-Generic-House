'use client';

import * as React from 'react';

/**
 * Registers the admin service worker.
 *
 * Mounted from the admin layout only, so the worker is never installed by a
 * customer browsing the public site. Scope '/' is required because the push
 * subscription belongs to the whole origin — but the worker itself handles
 * only `push` and `notificationclick`, so nothing about the public site's
 * loading behaviour changes.
 *
 * Renders nothing.
 */
export function AdminPwa() {
  React.useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker
      .register('/admin-sw.js', { scope: '/' })
      .catch((err) => console.warn('[admin-pwa] Service worker registration failed:', err));
  }, []);

  return null;
}
