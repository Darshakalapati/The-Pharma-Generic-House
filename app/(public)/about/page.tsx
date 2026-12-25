import Image from 'next/image';
import Link from 'next/link';
import { ShieldCheck, HeartHandshake, MapPin, ArrowRight } from 'lucide-react';
import { IMG } from '@/lib/images';
import { Rise } from '@/components/public/motion/scroll-reveal';
import { getDictionary, getLocale, t } from '@/lib/i18n';
import { getShopSettings } from '@/lib/settings';
import { testDayOf, testDayParams } from '@/lib/test-day';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title:
    'Our Story — A Neighbourhood Pharmacy in Governerpeta | The Pharma Generic House',
  description:
    'How The Pharma Generic House came to serve Governerpeta, Vijayawada — genuine medicines, honest advice, and the same faces behind the counter.',
  path: '/about',
});


export default async function AboutPage() {
  const locale = getLocale();
  const dict = getDictionary(locale);
  const testDayText = testDayParams(testDayOf(await getShopSettings()), locale);
  const VALUES = dict.about.values.map((v, i) => ({
    icon: [ShieldCheck, HeartHandshake, MapPin][i],
    ...v,
  }));
  return (
    <>
      <section className="pagehead about">
        <div className="wrap">
          <div className="a">
            <p className="kick">{dict.about.eyebrow}</p>
            <h1 className="h1">{dict.about.heading}</h1>
            <p className="lead">{dict.about.p1}</p>
            <p className="lead">{dict.about.p2}</p>
          </div>
          <div className="b">
            <p className="lead">{dict.about.p3}</p>
            <p className="lead">{t(dict.about.p4, testDayText)}</p>
            <p className="lead">{dict.about.p5}</p>
          </div>
        </div>
      </section>

      {/* Values */}
      <Rise as="section" className="panelw">
        <div className="panel mint aboutvals">
          <div className="wrap">
            <div className="hk">
              <p className="kick">{dict.about.valuesEyebrow}</p>
              <h2 className="h2">{dict.about.valuesHeading}</h2>
            </div>
            <div className="g3">
              {VALUES.map((v, i) => (
                <div key={v.title} className={i === 1 ? 'val lilac' : 'val'}>
                  <span className={i === 1 ? 'ico s lilac' : 'ico s mint'}>
                    <v.icon className="i" aria-hidden />
                  </span>
                  <b>{v.title}</b>
                  <span className="t">{v.body}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Rise>

      {/* Wide photo of the shop */}
      <Rise as="section" className="panelw aboutphoto">
        <div className="ph">
          <Image src={IMG.pharmacy.interiorWide} alt={dict.aboutTeaser.photoAlt} fill sizes="100vw" />
        </div>
      </Rise>

      {/* Closing invitation */}
      <Rise as="section" className="sec aboutclose">
        <div className="wrap">
          <h2 className="h2">{dict.about.closingHeading}</h2>
          <p className="lead">{dict.about.closingBody}</p>
          <div className="acts">
            <Link href="/contact" className="btn teal">
              {dict.about.contactUs}
              <ArrowRight className="i" aria-hidden />
            </Link>
            <Link href="/products" className="tlink">
              {dict.about.browseShelves}
            </Link>
          </div>
        </div>
      </Rise>
    </>
  );
}
