import Link from 'next/link';
import { Pill, UserRound, FlaskConical, MessageCircle, ArrowRight } from 'lucide-react';
import { TodayCard } from './today-card';
import { AskTile } from './ask-tile';
import type { Dictionary } from '@/lib/i18n/types';
import type { Schedule } from '@/lib/hours';
import type { TestDay } from '@/lib/test-day';
import type { Doctor } from '@/lib/types';

const TILE_ICONS = [Pill, UserRound, FlaskConical, MessageCircle];
const TILE_HREFS = ['/products', '/doctors', '/tests'];

/** "What do you need today?" with the four ways in, beside today's card. */
export function QuickActionDock({
  doctors,
  schedule,
  testDay,
  dict,
}: {
  doctors: Doctor[];
  schedule: Schedule;
  testDay: TestDay;
  dict: Dictionary;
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
            </div>
          </div>

          <TodayCard doctors={doctors} schedule={schedule} testDay={testDay} />
        </div>
      </div>
    </section>
  );
}
