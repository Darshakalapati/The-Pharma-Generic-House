'use client';

import * as React from 'react';
import { CreditCard, Gift, Store, Users, type LucideIcon } from 'lucide-react';

export type CardTabId = 'card' | 'shop' | 'rewards' | 'family';

const ICONS: Record<CardTabId, LucideIcon> = {
  card: CreditCard,
  shop: Store,
  rewards: Gift,
  family: Users,
};

export interface CardTab {
  id: CardTabId;
  label: string;
  /** A small count on the tab, e.g. rewards ready to use. */
  badge?: number;
  panel: React.ReactNode;
}

/**
 * The card's four screens and the bar at the bottom that switches between
 * them, like a wallet app.
 *
 * Every panel is rendered by the server and stays on the page; switching
 * only shows one and hides the rest, so a half-typed medicine search or the
 * reminder state is not lost by looking at another tab. The open tab is kept
 * in the address (#shop, #rewards, #family) so a reload, or a link sent by
 * staff, lands on the same screen.
 */
export function CardTabs({ tabs, ariaLabel }: { tabs: CardTab[]; ariaLabel: string }) {
  const [active, setActive] = React.useState<CardTabId>('card');
  const ids = tabs.map((t) => t.id).join(',');

  React.useEffect(() => {
    const fromAddress = () => {
      const id = window.location.hash.slice(1);
      if (ids.split(',').includes(id)) setActive(id as CardTabId);
      else if (!id) setActive('card');
    };
    fromAddress();
    window.addEventListener('hashchange', fromAddress);
    return () => window.removeEventListener('hashchange', fromAddress);
  }, [ids]);

  const go = (id: CardTabId) => {
    setActive(id);
    try {
      const base = window.location.pathname + window.location.search;
      window.history.replaceState(null, '', id === 'card' ? base : `${base}#${id}`);
    } catch {
      /* the address is a convenience only */
    }
    window.scrollTo(0, 0);
  };

  return (
    <>
      {tabs.map((tab) => (
        <div
          key={tab.id}
          id={`card-panel-${tab.id}`}
          role="tabpanel"
          aria-labelledby={`card-tab-${tab.id}`}
          hidden={tab.id !== active}
          className={tab.id === active ? 'flex flex-col gap-4' : 'hidden'}
        >
          {tab.panel}
        </div>
      ))}

      <nav
        aria-label={ariaLabel}
        className="fixed bottom-0 left-1/2 z-30 w-full max-w-md -translate-x-1/2 rounded-t-[1.375rem] bg-plum-deep px-3 pb-[max(0.625rem,env(safe-area-inset-bottom))] pt-1.5 shadow-[0_-10px_30px_-18px_rgba(74,30,66,0.7)]"
      >
        <div role="tablist" className="grid grid-cols-4">
          {tabs.map((tab) => {
            const Icon = ICONS[tab.id];
            const on = tab.id === active;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`card-tab-${tab.id}`}
                aria-selected={on}
                aria-controls={`card-panel-${tab.id}`}
                onClick={() => go(tab.id)}
                className={`relative flex min-h-[3.75rem] flex-col items-center justify-center gap-1 rounded-xl text-[0.75rem] leading-tight ${
                  on ? 'font-semibold text-bg' : 'font-medium text-[#D9C7D3]'
                }`}
              >
                <span className="relative">
                  <Icon className="h-6 w-6" strokeWidth={on ? 2 : 1.7} />
                  {tab.badge ? (
                    <span className="absolute -right-2.5 -top-1.5 grid h-[1.125rem] min-w-[1.125rem] place-items-center rounded-full bg-bg px-1 text-[0.6875rem] font-semibold leading-none text-plum-deep">
                      {tab.badge}
                    </span>
                  ) : null}
                </span>
                {tab.label}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
