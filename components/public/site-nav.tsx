'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Phone, X, Menu, ChevronRight } from 'lucide-react';
import { WhatsAppGlyph } from './whatsapp-glyph';
import { cn, whatsappLink, telLink } from '@/lib/utils';
import { SHOP_NAME, SHOP_PHONE, SHOP_WHATSAPP } from '@/lib/constants';
import { OpenStatus } from './open-status';
import { LanguageToggle } from './language-toggle';
import { SearchButton } from './search-button';
import { useT } from './i18n/language-provider';
import { t } from '@/lib/i18n/template';
import type { Schedule } from '@/lib/hours';

type NavKey = 'home' | 'products' | 'doctors' | 'diagnostics' | 'loyalty' | 'about' | 'contact';

const NAV: { href: string; key: NavKey }[] = [
  { href: '/', key: 'home' },
  { href: '/products', key: 'products' },
  { href: '/doctors', key: 'doctors' },
  { href: '/tests', key: 'diagnostics' },
  { href: '/loyalty', key: 'loyalty' },
  { href: '/about', key: 'about' },
  { href: '/contact', key: 'contact' },
];

interface Props {
  shopPhone?: string;
  shopWhatsApp?: string;
  schedule: Schedule;
}

/** "+91 98850 67198" reads as "98850 67198" on the Call button. */
function localNumber(phone: string) {
  return phone.replace(/^\s*\+?91[\s-]*/, '').trim() || phone;
}

export function SiteNav({
  shopPhone = SHOP_PHONE,
  shopWhatsApp = SHOP_WHATSAPP,
  schedule,
}: Props) {
  const { dict } = useT();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Lock body scroll while the phone menu is open
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  // Close the menu on route change
  useEffect(() => setOpen(false), [pathname]);

  // Esc closes the phone menu, like every other pop-up on the site.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

  const brand = (
    <Link className="brand" href="/" aria-label={dict.nav.homeAria}>
      <Image src="/logo.png" alt="" width={491} height={498} priority />
      <span>{SHOP_NAME}</span>
    </Link>
  );

  return (
    <>
      <header className={cn('hd', scrolled && 'sc')}>
        <div className="hd-in">
          {brand}

          <nav className="nav" aria-label={dict.fresh.mainMenu}>
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(item.href) ? 'page' : undefined}
              >
                {dict.nav[item.key]}
              </Link>
            ))}
          </nav>

          <div className="hd-r">
            <SearchButton />
            <a className="callbtn" href={telLink(shopPhone)}>
              <Phone className="i" aria-hidden />
              {t(dict.fresh.callNumber, { phone: localNumber(shopPhone) })}
            </a>
            <button
              type="button"
              className="menubtn"
              aria-haspopup="dialog"
              aria-expanded={open}
              aria-controls="menu"
              onClick={() => setOpen(true)}
            >
              <Menu className="i" aria-hidden />
              {dict.fresh.menu}
            </button>
          </div>
        </div>
      </header>

      {/* The phone menu. It opens below the announcement bar, so its Close
          button is never hidden behind the bar. */}
      {open && (
        <div id="menu" role="dialog" aria-modal="true" aria-label={dict.fresh.menu}>
          <div className="top">
            {brand}
            <button
              type="button"
              className="menubtn"
              style={{ display: 'inline-flex' }}
              aria-label={dict.nav.closeMenu}
              onClick={() => setOpen(false)}
            >
              <X className="i" aria-hidden />
              {dict.fresh.close}
            </button>
          </div>

          <div className="st">
            <OpenStatus schedule={schedule} />
            <LanguageToggle />
          </div>

          <nav id="menu-list" aria-label={dict.fresh.mainMenu}>
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(item.href) ? 'page' : undefined}
                onClick={() => setOpen(false)}
              >
                {dict.nav[item.key]}
                <ChevronRight className="i" aria-hidden />
              </Link>
            ))}
          </nav>

          <div className="bot">
            <div className="row">
              <a className="btn soft" href={telLink(shopPhone)}>
                <Phone className="i" aria-hidden />
                {dict.nav.call}
              </a>
              <a
                className="btn teal"
                href={whatsappLink(shopWhatsApp)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <WhatsAppGlyph className="wa" />
                {dict.nav.whatsapp}
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
