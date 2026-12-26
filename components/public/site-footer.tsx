import Link from 'next/link';
import Image from 'next/image';
import { Phone, MapPin, Clock } from 'lucide-react';
import { WhatsAppGlyph } from './whatsapp-glyph';
import {
  SHOP_NAME,
  SHOP_EMAIL,
  SHOP_ADDRESS_LINES,
  SHOP_REGISTRATIONS,
  getMapsUrl,
  PRESCRIPTION_WA_TEXT,
  PRESCRIPTION_WA_TEXT_TE,
} from '@/lib/constants';
import { formatHoursSegments, type Schedule } from '@/lib/hours';
import { OpenStatus } from './open-status';
import { whatsappLink, telLink } from '@/lib/utils';
import type { ShopSettings } from '@/lib/types';
import type { Dictionary, Locale } from '@/lib/i18n/types';

const COL_BROWSE: { key: keyof Dictionary['footer']['categories']; href: string }[] = [
  { key: 'general', href: '/products?cat=general' },
  { key: 'pharma', href: '/products?cat=pharma' },
  { key: 'ayurvedic', href: '/products?cat=ayurvedic' },
  { key: 'cosmetic', href: '/products?cat=cosmetic' },
];

const COL_SERVICES: { key: 'doctors' | 'diagnostics' | 'loyalty' | 'about'; href: string }[] = [
  { key: 'doctors', href: '/doctors' },
  { key: 'diagnostics', href: '/tests' },
  { key: 'loyalty', href: '/loyalty' },
  { key: 'about', href: '/about' },
];

export function SiteFooter({
  settings,
  schedule,
  dict,
  locale = 'en',
}: {
  settings: ShopSettings;
  schedule: Schedule;
  dict: Dictionary;
  locale?: Locale;
}) {
  const rxText = locale === 'te' ? PRESCRIPTION_WA_TEXT_TE : PRESCRIPTION_WA_TEXT;
  return (
    <footer>
      <div className="wrap">
        <div className="fb">
          <span className="d">
            <Image src="/logo.png" alt="" width={491} height={498} />
          </span>
          <b>{SHOP_NAME}</b>
        </div>
        <p className="tg">{dict.footer.tagline}</p>

        <div className="fcols">
          <div>
            <h3>{dict.footer.shop}</h3>
            <ul>
              <li>
                <MapPin className="i" aria-hidden />
                <a
                  href={getMapsUrl(settings.shop_address)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={dict.contact.openInMaps}
                >
                  {SHOP_ADDRESS_LINES.map((line) => (
                    <span key={line} className="ln">
                      {line}
                    </span>
                  ))}
                </a>
              </li>
              <li>
                <Phone className="i" aria-hidden />
                <a href={telLink(settings.shop_phone)} aria-label={dict.footer.call}>
                  {settings.shop_phone}
                </a>
              </li>
              <li>
                <WhatsAppGlyph className="wa" />
                <a
                  href={whatsappLink(settings.shop_whatsapp, rxText)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={dict.contact.openWhatsapp}
                >
                  {dict.footer.whatsappUs}
                </a>
              </li>
              <li>
                <Clock className="i" aria-hidden />
                <span>
                  <Link href="/contact#hours">
                    {/* One line per run of days, each kept whole. */}
                    {formatHoursSegments(schedule, dict).map((seg) => (
                      <span key={seg.label} className="ln nw">
                        {seg.label} {seg.hours}
                      </span>
                    ))}
                  </Link>
                  <OpenStatus schedule={schedule} />
                </span>
              </li>
            </ul>
          </div>

          <div>
            <h3>{dict.footer.browse}</h3>
            <ul>
              {COL_BROWSE.map((l) => (
                <li key={l.key}>
                  <Link href={l.href}>{dict.footer.categories[l.key]}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3>{dict.footer.services}</h3>
            <ul>
              {COL_SERVICES.map((l) => (
                <li key={l.key}>
                  <Link href={l.href}>{dict.nav[l.key]}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3>{dict.footer.getInTouch}</h3>
            <ul>
              <li>
                <Link href="/contact">{dict.footer.contactForm}</Link>
              </li>
              <li>
                <a
                  href={whatsappLink(settings.shop_whatsapp, rxText)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={dict.contact.openWhatsapp}
                >
                  {dict.nav.whatsapp}
                </a>
              </li>
              <li>
                <a href={telLink(settings.shop_phone)} aria-label={dict.footer.call}>
                  {dict.footer.call}
                </a>
              </li>
              <li>
                <a href={`mailto:${SHOP_EMAIL}`} className="brk">
                  {SHOP_EMAIL}
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Licence and registration numbers, the same on every page. */}
        <div className="regs">
          <h3>{dict.footer.registrations.title}</h3>
          <dl>
            {SHOP_REGISTRATIONS.map((r) => (
              <div key={r.key}>
                <dt>{dict.footer.registrations[r.key]}</dt>
                <dd>{r.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="bot">
          <span className="lg">
            <span>{dict.footer.rights}</span>
            <Link href="/privacy">{dict.footer.privacy}</Link>
            <Link href="/terms">{dict.footer.terms}</Link>
          </span>
          <i>{dict.footer.bottomTagline}</i>
        </div>
      </div>

      {/* The shop's name once more, very large and very quiet. */}
      <div className="wm" aria-hidden>
        {SHOP_NAME}
      </div>
    </footer>
  );
}
