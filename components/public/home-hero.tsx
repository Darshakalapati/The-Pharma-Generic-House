'use client';

import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';
import { KenBurnsPhoto, type KenBurnsSlide } from '@/components/public/ken-burns-photo';
import { SceneSettle } from './scene-settle';
import { WhatsAppGlyph } from '@/components/public/whatsapp-glyph';
import { whatsappLink } from '@/lib/utils';
import {
  SHOP_WHATSAPP,
  PRESCRIPTION_WA_TEXT,
  PRESCRIPTION_WA_TEXT_TE,
  GOOGLE_REVIEWS_URL,
  DIRECTORY_CATEGORIES,
} from '@/lib/constants';
import { useT } from '@/components/public/i18n/language-provider';
import { t } from '@/lib/i18n/template';

/** Stock interior, only used if no hero photo has been uploaded in the admin panel. */
const HERO_PHOTO =
  'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=1200&q=85&auto=format&fit=crop';

const FALLBACK_SLIDE: KenBurnsSlide = {
  id: 'fallback',
  image_url: HERO_PHOTO,
  alt_text: 'Inside The Pharma Generic House pharmacy',
};

const SINGLE_PHOTO_CYCLE_MS = 20000;
const MULTI_PHOTO_CYCLE_MS = 12000;

type DirectoryCategory = (typeof DIRECTORY_CATEGORIES)[number]['value'];

/** "Book an appointment →" carries its own arrow in the dictionary; the button draws one instead. */
function withoutArrow(label: string) {
  return label.replace(/\s*→\s*$/, '');
}

export function HomeHero({
  photos = [],
  googleRating = null,
  googleReviewCount = null,
  counts = null,
  testDay,
}: {
  photos?: KenBurnsSlide[];
  googleRating?: number | null;
  googleReviewCount?: number | null;
  /** How many items each medicine category holds; a category with no count shows its name alone. */
  counts?: Partial<Record<DirectoryCategory, number | null>> | null;
  /** Sunday Test Day hours, already written in the visitor's language. */
  testDay: { start: string; end: string };
}) {
  const { dict, locale } = useT();
  const rxText = locale === 'te' ? PRESCRIPTION_WA_TEXT_TE : PRESCRIPTION_WA_TEXT;
  const slides = photos.length > 0 ? photos : [FALLBACK_SLIDE];
  const cycleMs = slides.length > 1 ? MULTI_PHOTO_CYCLE_MS : SINGLE_PHOTO_CYCLE_MS;
  const hasRating = googleRating != null && googleReviewCount != null;

  return (
    <section className="panelw">
      <div className="panel mint hero">
        <div className="wrap">
          <div className="hero-l">
            <div>
              <span className="hpill">
                <i aria-hidden />
                {dict.hero.eyebrow}
              </span>
            </div>
            <h1>{dict.hero.headline}</h1>
            <p className="lead">{dict.hero.subhead}</p>

            <div className="hsearch">
              <label htmlFor="home-search">{dict.fresh.heroSearchLabel}</label>
              <form className="searchpill" action="/products" method="get" role="search">
                <Search aria-hidden />
                <input
                  id="home-search"
                  name="q"
                  type="search"
                  placeholder={dict.fresh.heroSearchPlaceholder}
                  autoComplete="off"
                />
                <button type="submit">{dict.fresh.search}</button>
              </form>
              <div className="hchips">
                {DIRECTORY_CATEGORIES.map((c) => {
                  const n = counts?.[c.value];
                  return (
                    <Link key={c.value} className="chip" href={`/products?dcat=${c.value}`}>
                      {dict.directory[c.value]}
                      {typeof n === 'number' && n > 0 && <b>{n.toLocaleString('en-IN')}</b>}
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="hrx">
              <a
                className="btn plum"
                href={whatsappLink(SHOP_WHATSAPP, rxText)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <WhatsAppGlyph className="wa" />
                {dict.hero.sendRx}
              </a>
              <p>{dict.hero.rxHelper}</p>
            </div>

            <div className="hlinks">
              <Link className="tlink" href="/products">
                {dict.hero.browse}
                <ArrowRight className="i" aria-hidden />
              </Link>
              <Link className="tlink" href="/doctors">
                {withoutArrow(dict.hero.bookAppt)}
                <ArrowRight className="i" aria-hidden />
              </Link>
            </div>
          </div>

          {/* A capsule holding the shop photo, a syrup bottle for Sunday Test Day
              and a pack of four tablets for the Google rating. Drawn at one size
              and placed by fresh-clinic.css, which also arranges them for phones. */}
          <div className={hasRating ? 'scene' : 'scene two'}>
            <SceneSettle />
            <div className="scene-in">
              <i className="gs" aria-hidden />
              <div className="o-capsule">
                <div className="ph">
                  <KenBurnsPhoto
                    slides={slides}
                    cycleMs={cycleMs}
                    zoomScale={1}
                    fallbackAlt={dict.hero.photoAlt}
                    // The capsule is tall and narrow and the photo covers it, so a
                    // wide photo is drawn about 540px across even though only a
                    // 124px slice shows. Asking for that width keeps it sharp.
                    sizes="560px"
                    priority
                  />
                </div>
              </div>

              <div className="o-bottle">
                <i className="lid" aria-hidden />
                <i className="collar" aria-hidden />
                <i className="neck" aria-hidden />
                <div className="glass">
                  <div className="label">
                    <span className="t">{dict.diagnostics.sundayEyebrow}</span>
                    <span className="s">{dict.fresh.capTestSub}</span>
                    <i className="rule" aria-hidden />
                    <span className="time">
                      {t(dict.fresh.capTimeTop, testDay)} {t(dict.fresh.capTimeBottom, testDay)}
                    </span>
                    <Link href="/tests">{dict.fresh.bookATest}</Link>
                  </div>
                </div>
              </div>

              {hasRating && (
                <div className="o-pack">
                  <div className="pill">
                    <span className="big">{googleRating!.toFixed(1)}</span>
                  </div>
                  <div className="pill">
                    <span className="sm">
                      {dict.fresh.ratingOutOf}
                      <br />
                      {dict.reviews.onGoogle}
                    </span>
                  </div>
                  <div className="pill">
                    <span className="num">
                      {t(dict.fresh.reviewsCount, { n: googleReviewCount!.toLocaleString('en-IN') })}
                    </span>
                  </div>
                  <a className="pill" href={GOOGLE_REVIEWS_URL} target="_blank" rel="noopener noreferrer">
                    {dict.fresh.readThem}
                  </a>
                </div>
              )}

              <i className="deco cap2" aria-hidden />
              <i className="deco dot" aria-hidden />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
