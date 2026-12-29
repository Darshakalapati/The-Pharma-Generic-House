'use client';

import * as React from 'react';

/**
 * Times the settling of the capsule, bottle and tablet pack at the top of the
 * home page.
 *
 * The movement itself is CSS and plays as the page opens, which is right on a
 * computer, where the three objects are on screen from the start. On a phone
 * they sit below the headline and it would be over before anyone scrolled to
 * them. So when they start off screen, this holds them back (the `wait` class)
 * and lets them go once about a third of them has come into view.
 *
 * Without JavaScript the CSS simply plays on load, and nothing is ever hidden.
 */
export function SceneSettle() {
  const marker = React.useRef<HTMLSpanElement | null>(null);

  React.useEffect(() => {
    const scene = marker.current?.closest('.scene');
    if (!scene || typeof IntersectionObserver === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Already on screen: the movement is playing, leave it alone.
    if (scene.getBoundingClientRect().top < window.innerHeight * 0.8) return;

    scene.classList.add('wait');
    const watcher = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          scene.classList.remove('wait');
          watcher.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    watcher.observe(scene);
    return () => {
      watcher.disconnect();
      scene.classList.remove('wait');
    };
  }, []);

  return <span ref={marker} hidden />;
}
