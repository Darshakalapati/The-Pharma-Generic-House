'use client';

import { Rise } from '@/components/public/motion/scroll-reveal';
import { useT } from './i18n/language-provider';

// Real figures from the shop. Change them here when they change.
const STATS: { value: string; key: 'customersDaily' | 'rxDaily' | 'rxSince' | 'years' }[] = [
  { value: '125+', key: 'customersDaily' },
  { value: '50+', key: 'rxDaily' },
  { value: '30,000+', key: 'rxSince' },
  { value: '7+', key: 'years' },
];

/** The shop in four numbers, each written on a two-colour capsule. */
export function HomeStats() {
  const { dict } = useT();

  return (
    <Rise as="section" className="sec s-numbers">
      <div className="wrap">
        <p className="kick">{dict.stats.eyebrow}</p>
        <div className="numcaps">
          {STATS.map((stat) => (
            <div key={stat.key} className="numcap">
              <b>{stat.value}</b>
              <span>{dict.stats[stat.key]}</span>
            </div>
          ))}
        </div>
        <p className="cap2">{dict.stats.caption}</p>
      </div>
    </Rise>
  );
}
