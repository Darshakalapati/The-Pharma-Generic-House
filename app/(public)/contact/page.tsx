import { Phone, MapPin, ArrowRight, Clock } from 'lucide-react';
import { ContactForm } from '@/components/public/contact-form';
import { WhatsAppGlyph } from '@/components/public/whatsapp-glyph';
import { getShopSettings, getSchedule } from '@/lib/settings';
import { whatsappLink, telLink } from '@/lib/utils';
import { SHOP_EMAIL, SHOP_ADDRESS_LINES, getMapsUrl } from '@/lib/constants';
import { formatHoursDetailed } from '@/lib/hours';
import { OpenStatus } from '@/components/public/open-status';
import { CallbackBand } from '@/components/public/callback-band';
import { Rise } from '@/components/public/motion/scroll-reveal';
import { getDictionary, getLocale } from '@/lib/i18n';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title:
    'Contact & Directions — Governerpeta, Vijayawada | The Pharma Generic House',
  description:
    'Call, WhatsApp or visit us opposite Golden Pavilion, Governerpeta, Vijayawada. Opening hours, directions and a message form.',
  path: '/contact',
});

export default async function ContactPage() {
  const dict = getDictionary(getLocale());
  const [settings, schedule] = await Promise.all([getShopSettings(), getSchedule()]);
  const hoursRows = formatHoursDetailed(schedule, dict);
  const mapEmbedUrl = `https://www.google.com/maps?q=${encodeURIComponent(
    settings.shop_address
  )}&output=embed`;

  return (
    <>
      <section className="pagehead">
        <div className="wrap">
          <p className="kick">{dict.contact.eyebrow}</p>
          <h1 className="h1">{dict.contact.heading}</h1>
          <p className="lead">{dict.contact.sub}</p>
        </div>
      </section>

      {/* Three ways to reach the shop */}
      <section className="ways">
        <div className="wrap">
          <div className="g3">
            <a href={telLink(settings.shop_phone)} className="way mint">
              <span className="ico s">
                <Phone className="i" aria-hidden />
              </span>
              <span className="k">{dict.contact.callUsEyebrow}</span>
              <span className="v">{settings.shop_phone}</span>
              <span className="tlink sm">
                {dict.contact.tapToCall}
                <ArrowRight className="i" aria-hidden />
              </span>
            </a>

            <a
              href={whatsappLink(settings.shop_whatsapp, 'Hello, I have a question.')}
              target="_blank"
              rel="noopener noreferrer"
              className="way lilac"
            >
              <span className="ico s">
                <WhatsAppGlyph className="wa" />
              </span>
              <span className="k">{dict.contact.whatsappMsgEyebrow}</span>
              <span className="v">{settings.shop_phone}</span>
              <span className="tlink sm plum">
                {dict.contact.openChat}
                <ArrowRight className="i" aria-hidden />
              </span>
            </a>

            <a
              href={getMapsUrl(settings.shop_address)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={dict.contact.openInMaps}
              className="way mint"
            >
              <span className="ico s">
                <MapPin className="i" aria-hidden />
              </span>
              <span className="k">{dict.contact.visitEyebrow}</span>
              <span className="v sm">
                {SHOP_ADDRESS_LINES.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </span>
              <span className="tlink sm">
                {dict.contact.getDirections}
                <ArrowRight className="i" aria-hidden />
              </span>
            </a>
          </div>
        </div>
      </section>

      {/* The phone-first option */}
      <CallbackBand phone={settings.shop_phone} schedule={schedule} tone="lilac" />

      {/* Message form, with the week's hours beside it */}
      <Rise as="section" className="panelw msgw">
        <div className="panel mint msg">
          <div className="wrap">
            <div className="l">
              <p className="kick">{dict.contact.sendEyebrow}</p>
              <h2 className="h2">{dict.contact.sendHeading}</h2>
              <p className="lead">{dict.contact.sendSub}</p>

              <div id="hours" className="hrs">
                <div className="hh">
                  <p className="kick">
                    <Clock className="i" aria-hidden />
                    {dict.contact.shopHours}
                  </p>
                  <OpenStatus schedule={schedule} className="pill" />
                </div>
                <dl>
                  {hoursRows.map((row) => (
                    <div key={row.day} className={row.isSunday ? 'hours sun' : 'hours'}>
                      <dt>
                        {row.day}
                        {row.isSunday && <span className="tag">{dict.diagnostics.testDay}</span>}
                      </dt>
                      <dd>{row.hours}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>

            <div className="formcard">
              <ContactForm />
            </div>
          </div>
        </div>
      </Rise>

      {/* Map */}
      <Rise as="section" className="panelw mapw">
        <div className="map">
          <iframe
            title={dict.contact.mapTitle}
            src={mapEmbedUrl}
            className="map-soft"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </Rise>
    </>
  );
}
