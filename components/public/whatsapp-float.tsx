'use client';

import { WhatsAppGlyph } from './whatsapp-glyph';
import { useT } from './i18n/language-provider';
import { useWhatsAppHelper } from './whatsapp-helper';

/** The round WhatsApp button on wider screens. Phones use the bar at the bottom instead. */
export function WhatsAppFloat() {
  const { dict } = useT();
  const { open } = useWhatsAppHelper();
  return (
    <button type="button" id="wa-float" onClick={open} aria-label={dict.whatsappHelper.openHelper}>
      <WhatsAppGlyph className="wa" />
    </button>
  );
}
