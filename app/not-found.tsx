import Link from 'next/link';
import Image from 'next/image';
import { SiteNav } from '@/components/public/site-nav';
import { SiteFooter } from '@/components/public/site-footer';
import { WhatsAppGlyph } from '@/components/public/whatsapp-glyph';
import { getShopSettings, getSchedule } from '@/lib/settings';
import { getDictionary, getLocale } from '@/lib/i18n';
import { LanguageProvider } from '@/components/public/i18n/language-provider';
import { WhatsAppHelperProvider } from '@/components/public/whatsapp-helper';
import { SearchProvider } from '@/components/public/search-modal';
import { UtilityBar } from '@/components/public/utility-bar';
import { whatsappLink } from '@/lib/utils';
import { WhatsAppFloat } from '@/components/public/whatsapp-float';
import { MobileActionBar } from '@/components/public/mobile-action-bar';
import { freshFontVars } from '@/components/public/fresh-fonts';

export const metadata = { title: 'Page not found' };

const LINKS: { href: string; key: 'home' | 'products' | 'contact' }[] = [
  { href: '/', key: 'home' },
  { href: '/products', key: 'products' },
  { href: '/contact', key: 'contact' },
];

/**
 * Branded 404. Lives at the app root rather than inside the (public) group, so
 * it renders the nav and footer itself to match the rest of the site.
 */
export default async function NotFound() {
  const locale = getLocale();
  const dict = getDictionary(locale);
  const [settings, schedule] = await Promise.all([getShopSettings(), getSchedule()]);

  return (
    <LanguageProvider dict={dict} locale={locale}>
      {/* The 404 renders its own chrome, so it needs the same wrapper and the
          same providers the public layout supplies — the nav's search button
          and the footer's WhatsApp row both read from them. */}
      <div className={`fc ${freshFontVars}${locale === 'te' ? ' fc-te' : ''}`}>
        <WhatsAppHelperProvider
          whatsapp={settings.shop_whatsapp}
          schedule={schedule}
          replyNote={settings.whatsapp_reply_note}
        >
          <SearchProvider>
            <UtilityBar schedule={schedule} dict={dict} />
            <SiteNav
              shopPhone={settings.shop_phone}
              shopWhatsApp={settings.shop_whatsapp}
              schedule={schedule}
            />

            <main className="nf">
              <div className="wrap">
                <Image src="/logo.png" alt="" width={491} height={498} className="mark" />
                <h1 className="h2">{dict.notFound.heading}</h1>
                <p className="lead">{dict.notFound.line}</p>

                <div className="links">
                  {LINKS.map((l) => (
                    <Link key={l.href} href={l.href} className="tlink ul">
                      {dict.notFound[l.key]}
                    </Link>
                  ))}
                </div>

                <a
                  href={whatsappLink(settings.shop_whatsapp, 'Hello, I have a question.')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn teal"
                >
                  <WhatsAppGlyph className="wa" />
                  {dict.notFound.whatsappCta}
                </a>
              </div>
            </main>

            <SiteFooter settings={settings} schedule={schedule} dict={dict} locale={locale} />
            <WhatsAppFloat />
            <MobileActionBar phone={settings.shop_phone} />
          </SearchProvider>
        </WhatsAppHelperProvider>
      </div>
    </LanguageProvider>
  );
}
