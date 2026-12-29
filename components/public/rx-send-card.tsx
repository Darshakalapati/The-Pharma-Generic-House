'use client';

import * as React from 'react';
import { PRESCRIPTION_WA_TEXT, PRESCRIPTION_WA_TEXT_TE, SHOP_WHATSAPP } from '@/lib/constants';
import { whatsappLink } from '@/lib/utils';
import { HelperArt } from './helper-art';
import { WhatsAppGlyph } from './whatsapp-glyph';
import { useT } from './i18n/language-provider';

/**
 * "Send your prescription on WhatsApp", with a drawing, under the shelf on the
 * Medicines page.
 *
 * The page's top section and the home page already carry this button. This one
 * sits where someone has just looked through a list of salt names and may know
 * only the brand name on their strip. It opens the same chat with the same
 * message as the other two.
 */
export function RxSendCard() {
  const { dict, locale } = useT();
  const text = locale === 'te' ? PRESCRIPTION_WA_TEXT_TE : PRESCRIPTION_WA_TEXT;

  return (
    <div className="helper rxsend">
      <span className="art" aria-hidden>
        <HelperArt kind="rx" />
      </span>
      <div className="tx">
        <h3 className="ht">{dict.helpers.rx.title}</h3>
        <p>{dict.helpers.rx.body}</p>
        <a
          className="btn teal"
          href={whatsappLink(SHOP_WHATSAPP, text)}
          target="_blank"
          rel="noopener noreferrer"
        >
          <WhatsAppGlyph className="i" />
          {dict.hero.sendRx}
        </a>
      </div>
    </div>
  );
}
