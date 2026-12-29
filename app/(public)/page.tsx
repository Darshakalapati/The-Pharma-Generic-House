import Link from 'next/link';
import Image from 'next/image';
import {
  Pill,
  Leaf,
  Sparkles,
  UserRound,
  ScrollText,
  ArrowRight,
  Phone,
  MapPin,
  FlaskConical,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getShopSettings, getSchedule } from '@/lib/settings';
import { getDictionary, getLocale, t } from '@/lib/i18n';
import { cardStrings, fill } from '@/lib/loyalty-i18n';
import { LOYALTY_DISCOUNT_PERCENT, STREAK_MONTHS, joinPath } from '@/lib/loyalty';
import { formatHoursSegments } from '@/lib/hours';
import { testDayOf, testDayParams } from '@/lib/test-day';
import { whatsappLink, telLink } from '@/lib/utils';
import { IMG } from '@/lib/images';
import { DIRECTORY_CATEGORIES } from '@/lib/constants';
import { WhatsAppGlyph } from '@/components/public/whatsapp-glyph';
import { VideoTestimonials } from '@/components/public/video-testimonials';
import { CustomerReviews } from '@/components/public/customer-reviews';
import { PromoBanners } from '@/components/public/promo-banners';
import { HomeHero } from '@/components/public/home-hero';
import { DoctorsCarousel } from '@/components/public/doctors-carousel';
import { HomeStats } from '@/components/public/home-stats';
import { QuickActionDock } from '@/components/public/quick-action-dock';
import { RefillCard } from '@/components/public/refill-card';
import { FaqSection } from '@/components/public/faq-section';
import { SectionDots } from '@/components/public/section-dots';
import { FamilyStory } from '@/components/public/family-story';
import { ShopJsonLd } from '@/components/public/shop-json-ld';
import { CallbackBand } from '@/components/public/callback-band';
import { ContrastBand } from '@/components/public/contrast-band';
import { RxCard } from '@/components/public/rx-card';
import { CallbackSlideIn } from '@/components/public/callback-slidein';
import { pageMetadata } from '@/lib/seo';
import { Rise } from '@/components/public/motion/scroll-reveal';
import type { Doctor, FamilyMember, HeroPhoto, MedicalTest } from '@/lib/types';

// "What we offer" cards — icon, colour and where each one leads. Titles and
// bodies come from the dictionary, in the same order.
const OFFERS = [
  { icon: Pill, tone: 'mint', href: '/products?cat=general' },
  { icon: Leaf, tone: 'lilac', href: '/products?cat=ayurvedic' },
  { icon: Sparkles, tone: 'mint', href: '/products?cat=cosmetic' },
  { icon: UserRound, tone: 'lilac', href: '/doctors' },
] as const;

const FEATURED_TEST_NAMES = [
  'Thyroid Profile Total (T3, T4, TSH)',
  'Aarogyam 1.3 (Full Body Checkup)',
  'Diabetes Screening (HbA1c + Fasting Sugar)',
  'Vitamin D (25-OH)',
  'Lipid Profile',
  'Complete Blood Count (CBC)',
];

// "Our shelves" tiles. No photographs: an icon on a soft colour panel.
const PRODUCT_TILES = [
  { icon: Pill, tone: 'lilac', href: '/products?tab=directory' },
  { icon: ScrollText, tone: 'mint', href: '/products?cat=pharma' },
  { icon: Leaf, tone: 'mint', href: '/products?cat=ayurvedic' },
  { icon: Sparkles, tone: 'lilac', href: '/products?cat=cosmetic' },
] as const;

/** "Read more about us →" carries its own arrow in the dictionary; links here draw one instead. */
function withoutArrow(label: string) {
  return label.replace(/\s*→\s*$/, '');
}

export const metadata = pageMetadata({
  title:
    'The Pharma Generic House — Pharmacy in Vijayawada | Medicines, Doctors, Lab Tests',
  description:
    'Neighbourhood pharmacy opposite Golden Pavilion, Governerpeta, Vijayawada. Genuine medicines ordered over WhatsApp, doctor consultations, and Sunday ThyroCare lab tests with home collection.',
  path: '/',
});

export default async function HomePage() {
  const supabase = createClient();
  const locale = getLocale();
  const dict = getDictionary(locale);
  // The loyalty card's row under "What do you need today?": the card's own words, so the offer reads the same everywhere.
  const cardWords = cardStrings(locale);
  const cardRow = {
    label: cardWords.joinEyebrow,
    helper: fill(cardWords.homeRowHelper, { total: STREAK_MONTHS, pct: LOYALTY_DISCOUNT_PERCENT }),
    href: joinPath(),
  };
  const [settings, schedule] = await Promise.all([getShopSettings(), getSchedule()]);
  const hoursSegments = formatHoursSegments(schedule, dict);
  const testDay = testDayOf(settings);
  const testDayText = testDayParams(testDay, locale);

  // hero_photos and family_members arrive with migrations 0009 / 0010. Until
  // those are applied the queries just return an error and `data` is null, and
  // both sections fall back to their built-in content — so the page renders
  // correctly either way.
  const [
    { data: doctors },
    { data: tests },
    { count: totalTestsCount },
    { data: heroPhotos },
    { data: familyMembers },
    categoryCounts,
  ] = await Promise.all([
    supabase
      .from('doctors')
      .select('*')
      // No limit — the carousel carries every active doctor.
      .eq('is_active', true)
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: true }),
    supabase
      .from('tests')
      .select('*')
      .eq('is_active', true)
      .in('name', FEATURED_TEST_NAMES),
    supabase
      .from('tests')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true),
    supabase
      .from('hero_photos')
      .select('*')
      .eq('is_active', true)
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: true }),
    supabase
      .from('family_members')
      .select('*')
      .eq('is_active', true)
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: true })
      .limit(1),
    // How many items each medicine category holds, for the chips under the
    // hero's search box. Counts only — no rows are read.
    Promise.all(
      DIRECTORY_CATEGORIES.map((c) =>
        supabase
          .from('products')
          .select('id', { count: 'exact', head: true })
          .eq('listing_type', 'directory')
          .eq('category', c.value)
      )
    ),
  ]);

  const docs: Doctor[] = doctors ?? [];
  const heroSlides = ((heroPhotos as HeroPhoto[] | null) ?? []).map((p) => ({
    id: p.id,
    image_url: p.image_url,
    alt_text: p.alt_text,
  }));
  const featuredMember = ((familyMembers as FamilyMember[] | null) ?? [])[0] ?? null;
  // Render featured tests in the curated order (Supabase .in() is unordered).
  const featuredOrder = new Map(FEATURED_TEST_NAMES.map((n, i) => [n, i]));
  const testList: MedicalTest[] = ((tests as MedicalTest[]) ?? [])
    .slice()
    .sort((a, b) => (featuredOrder.get(a.name) ?? 99) - (featuredOrder.get(b.name) ?? 99));
  const totalTests = totalTestsCount ?? testList.length;
  const dirCounts = Object.fromEntries(
    DIRECTORY_CATEGORIES.map((c, i) => [c.value, categoryCounts[i]?.count ?? null])
  );

  return (
    <>
      <ShopJsonLd schedule={schedule} />
      <SectionDots />

      {/* 1. Hero: who we are, the medicine search, and the prescription hand-off */}
      <div id="hero">
        <HomeHero
          photos={heroSlides}
          googleRating={settings.google_rating}
          googleReviewCount={settings.google_review_count}
          counts={dirCounts}
          testDay={{ start: String(testDayText.start), end: String(testDayText.end) }}
        />
      </div>

      {/* 2. The four ways in and the loyalty card's row, beside what is happening at the shop today */}
      <div id="today">
        <QuickActionDock doctors={docs} schedule={schedule} testDay={testDay} dict={dict} card={cardRow} />
      </div>

      {/* Refill reminder: one more way in, for regular medicines. */}
      <section className="helpers">
        <div className="wrap">
          <RefillCard />
        </div>
      </section>

      {/* 3. Trust line */}
      <section className="s-trust">
        <div className="wrap">
          <p className="trust">
            <span>{dict.trustbar.builtOnTrust}</span>
            <span>{dict.trustbar.thyro}</span>
            <span>{dict.trustbar.homeCollection}</span>
            {hoursSegments.map((seg) => (
              <span key={seg.label}>
                {seg.label} {seg.hours}
              </span>
            ))}
          </p>
        </div>
      </section>

      {/* 4. What we offer */}
      <Rise as="section" id="offer" className="panelw">
        <div className="panel mint s-offer">
          <div className="wrap">
            <div className="hk">
              <p className="kick">{dict.offer.eyebrow}</p>
              <h2 className="h2">{dict.offer.heading}</h2>
            </div>
            <div className="g4">
              {OFFERS.map((o, i) => (
                <Link key={o.href} href={o.href} className="offer">
                  <span className={`ico s ${o.tone}`}>
                    <o.icon className="i" aria-hidden />
                  </span>
                  <b>{dict.offer.cards[i].title}</b>
                  <span className="bd">{dict.offer.cards[i].body}</span>
                  <span className={o.tone === 'lilac' ? 'tlink plum' : 'tlink'}>
                    {dict.offer.learnMore}
                    <ArrowRight className="i" aria-hidden />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </Rise>

      {/* 5. Offer banners from the admin panel (nothing is drawn when none is active) */}
      <PromoBanners />

      {/* 6. By the numbers */}
      <div id="numbers">
        <HomeStats />
      </div>

      {/* 7. The highlight line */}
      <ContrastBand dict={dict} locale={locale} settings={settings} />

      {/* 8. The person behind the shop */}
      <div id="story">
        <FamilyStory member={featuredMember} dict={dict} />
      </div>

      {/* 9. Doctors */}
      {docs.length > 0 && (
        <Rise as="section" id="doctors" className="sec s-list">
          <div className="wrap">
            <div className="sechead">
              <div className="hk">
                <p className="kick">{dict.doctors.eyebrow}</p>
                <h2 className="h2">{dict.doctors.heading}</h2>
              </div>
              <p className="lead">{dict.doctors.sub}</p>
            </div>
            <DoctorsCarousel doctors={docs} />
          </div>
        </Rise>
      )}

      {/* 10. Videos (hidden when no video is active) */}
      <VideoTestimonials />

      {/* 11. Google reviews (hidden when no review is active) */}
      <CustomerReviews />

      {/* 12. Sunday lab tests */}
      <Rise as="section" id="diagnostics" className="panelw">
        <div className="panel s-tests">
          <div className="wrap">
            <div className="twocol">
              <div className="tx">
                <p className="opener">{t(dict.diagnostics.sceneOpener, testDayText)}</p>
                <p className="kick">{dict.diagnostics.eyebrow}</p>
                <h2 className="h2">{dict.diagnostics.heading}</h2>
                <p className="bd">{t(dict.diagnostics.body, testDayText)}</p>
                <div>
                  <Link href="/tests" className="btn white">
                    {dict.diagnostics.bookTest}
                    <ArrowRight className="i" aria-hidden />
                  </Link>
                </div>
              </div>
              <div className="ph">
                <Image
                  src={settings.diagnostics_photo_url || IMG.diagnostics.labEquipment}
                  alt="Lab equipment for diagnostic tests"
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
              </div>
            </div>

            {testList.length > 0 && (
              <>
                <div className="g3">
                  {testList.map((test) => (
                    <div key={test.id} className="ftest">
                      <span className="ico">
                        <FlaskConical className="i" aria-hidden />
                      </span>
                      <span>
                        <b>{test.name}</b>
                        <small>{test.description?.split('.')[0] ?? ''}</small>
                      </span>
                    </div>
                  ))}
                </div>
                <p className="showing">
                  {t(dict.diagnostics.showing, { shown: testList.length, total: totalTests })}{' '}
                  <Link href="/tests">{dict.diagnostics.viewAll}</Link>
                </p>
              </>
            )}
          </div>
        </div>
      </Rise>

      {/* 13. Our shelves */}
      <Rise as="section" className="sec s-list">
        <div className="wrap">
          <div className="sechead">
            <div className="hk">
              <p className="kick">{dict.shelves.eyebrow}</p>
              <h2 className="h2">{dict.shelves.heading}</h2>
            </div>
            <p className="lead">{dict.shelves.sub}</p>
          </div>
          <div className="g4">
            {PRODUCT_TILES.map((tile, i) => (
              <Link key={tile.href} href={tile.href} className="shelf">
                <span className={`pic ${tile.tone}`}>
                  <span className="ico">
                    <tile.icon className="i" aria-hidden />
                  </span>
                </span>
                <span className="bd">
                  <b>{dict.shelves.tiles[i].title}</b>
                  <span className="tx">{dict.shelves.tiles[i].body}</span>
                  <span className="tlink">
                    {dict.shelves.browseLink}
                    <ArrowRight className="i" aria-hidden />
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </Rise>

      {/* 14. About the shop */}
      <Rise as="section" className="sec t0">
        <div className="wrap twocol s-about">
          <div className="tx">
            <p className="kick">{dict.aboutTeaser.eyebrow}</p>
            <h2 className="h2">{dict.aboutTeaser.heading}</h2>
            <p className="lead">{dict.aboutTeaser.body1}</p>
            <p className="lead">{dict.aboutTeaser.body2}</p>
            <div>
              <Link href="/about" className="tlink">
                {withoutArrow(dict.aboutTeaser.readMore)}
                <ArrowRight className="i" aria-hidden />
              </Link>
            </div>
          </div>
          <div className="ph">
            <Image
              src={settings.about_photo_url || IMG.pharmacy.interior}
              alt={dict.aboutTeaser.photoAlt}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
            />
          </div>
        </div>
      </Rise>

      {/* 15. Questions (hidden when no question is active) */}
      <FaqSection />

      {/* 16. The prescription slip */}
      <Rise as="section" className="sec t0">
        <div className="wrap">
          <RxCard dict={dict} schedule={schedule} />
        </div>
      </Rise>

      {/* 17. Order medicines on call */}
      <CallbackBand
        phone={settings.shop_phone}
        schedule={schedule}
      />

      {/* 18. Contact band */}
      <Rise as="section" className="panelw s-contactw">
        <div className="panel s-contact">
          <div className="wrap">
            <h2 className="h2">{dict.contactCta.heading}</h2>
            <p className="sub">{dict.contactCta.sub}</p>
            <div className="acts">
              <a href={telLink(settings.shop_phone)} className="btn line">
                <Phone className="i" aria-hidden />
                {dict.nav.callUs}
              </a>
              <a
                href={whatsappLink(settings.shop_whatsapp)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn white"
              >
                <WhatsAppGlyph className="wa" />
                {dict.nav.whatsapp}
              </a>
              <Link href="/contact" className="btn line">
                <MapPin className="i" aria-hidden />
                {dict.contactCta.visit}
              </Link>
            </div>
            <p className="hrs">
              {hoursSegments.map((seg, i) => (
                <span key={seg.label}>
                  {i > 0 && <span aria-hidden> · </span>}
                  <span className="nw">
                    {seg.label} {seg.hours}
                  </span>
                </span>
              ))}
            </p>
          </div>
        </div>
      </Rise>

      <CallbackSlideIn phone={settings.shop_phone} schedule={schedule} />
    </>
  );
}
