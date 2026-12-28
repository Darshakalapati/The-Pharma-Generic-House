import Link from 'next/link';
import { Pill, UserRound, FlaskConical, MessageCircle, ArrowRight, CreditCard } from 'lucide-react';
import { TodayCard } from './today-card';
import { AskTile } from './ask-tile';
import type { Dictionary } from '@/lib/i18n/types';
import type { Schedule } from '@/lib/hours';
import type { TestDay } from '@/lib/test-day';
import type { Doctor } from '@/lib/types';

const TILE_ICONS = [Pill, UserRound, FlaskConical, MessageCircle];
const TILE_HREFS = ['/products', '/doctors', '/tests'];

/**
 * "What do you need today?" with the four ways in and, under them, the
 * loyalty card's row, beside today's card.
 */
export function QuickActionDock({
  doctors,
  schedule,
  testDay,
  dict,
  card,
}: {
  doctors: Doctor[];
  schedule: Schedule;
  testDay: TestDay;
  dict: Dictionary;
  /** The loyalty card's row: its words and the page it opens. Left out, no row is drawn. */
  card?: { label: string; helper: string; href: string };
}) {
  return (
    <section className="sec dockw">
      <div className="wrap">
        <div className="dock">
          <div className="dock-l">
            <h2 className="h2">{dict.dock.heading}</h2>

            <div className="acts2">
              {dict.dock.tiles.map((tile, i) => {
                const Icon = TILE_ICONS[i];
                const tone = i % 2 === 0 ? 'mint' : 'lilac';
                const inner = (
                  <>
                    <span className="ico">
                      <Icon className="i" aria-hidden />
                    </span>
                    <span className="tx">
                      <b>{tile.label}</b>
                      <small>{tile.helper}</small>
                    </span>
                    <ArrowRight className="i" aria-hidden />
                  </>
                );

                // The fourth tile opens the WhatsApp helper rather than a page.
                return i === 3 ? (
                  <AskTile key={tile.label} className={`act2 ${tone}`}>
                    {inner}
                  </AskTile>
                ) : (
                  <Link key={tile.label} href={TILE_HREFS[i]} className={`act2 ${tone}`}>
                    {inner}
                  </Link>
                );
              })}

              {/* The one offer among the ways in: plum, and full width where the rows sit side by side. */}
              {card && (
                <Link href={card.href} className="act2 plum">
                  <span className="ico">
                    <CreditCard className="i" aria-hidden />
                  </span>
                  <span className="tx">
                    <b>{card.label}</b>
                    <small>{card.helper}</small>
                  </span>
                  <ArrowRight className="i" aria-hidden />
                </Link>
              )}
            </div>
          </div>

          <TodayCard doctors={doctors} schedule={schedule} testDay={testDay} />
        </div>
      </div>
    </section>
  );
}
