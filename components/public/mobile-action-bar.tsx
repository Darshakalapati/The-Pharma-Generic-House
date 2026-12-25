'use client';

import { Phone } from 'lucide-react';
import { WhatsAppGlyph } from './whatsapp-glyph';
import { telLink } from '@/lib/utils';
import { useT } from './i18n/language-provider';
import { useWhatsAppHelper } from './whatsapp-helper';

/** Call and WhatsApp, always one tap away on a phone. */
export function MobileActionBar({ phone }: { phone: string }) {
  const { dict } = useT();
  const { open } = useWhatsAppHelper();
  return (
    <div id="bar">
      <a className="call" href={telLink(phone)}>
        <Phone className="i" aria-hidden />
        {dict.nav.call}
      </a>
      <button type="button" className="wab" onClick={open}>
        <WhatsAppGlyph className="wa" />
        {dict.nav.whatsapp}
      </button>
    </div>
  );
}
