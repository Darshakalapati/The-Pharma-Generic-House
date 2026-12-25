'use client';

import * as React from 'react';
import { X, ChevronRight } from 'lucide-react';
import { WhatsAppGlyph } from './whatsapp-glyph';
import { useT } from './i18n/language-provider';
import { useWhatsAppHelper } from './whatsapp-helper-context';
import { getOpenStatus, formatClock, type Schedule } from '@/lib/hours';
import { whatsappLink, cn } from '@/lib/utils';
import { PRESCRIPTION_WA_TEXT, PRESCRIPTION_WA_TEXT_TE } from '@/lib/constants';

export function HelperCard({
  whatsapp,
  schedule,
  replyNote,
}: {
  whatsapp: string;
  schedule: Schedule;
  replyNote: string;
}) {
  const { dict, locale } = useT();
  const { isOpen, close } = useWhatsAppHelper();
  const ref = React.useRef<HTMLDivElement | null>(null);
  const [status, setStatus] = React.useState<ReturnType<typeof getOpenStatus> | null>(null);
  const [nextOpen, setNextOpen] = React.useState<string>('');

  React.useEffect(() => {
    if (!isOpen) return;
    const now = new Date();
    setStatus(getOpenStatus(schedule, now, dict));
    // The opening time to quote when we're shut.
    const today = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      weekday: 'short',
    }).format(now);
    const order = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
    const idx = order.indexOf(today.toLowerCase().slice(0, 3) as (typeof order)[number]);
    for (let step = 0; step <= 7; step++) {
      const day = schedule[order[(Math.max(0, idx) + step) % 7]];
      if (day && !day.closed && day.open) {
        setNextOpen(formatClock(day.open));
        break;
      }
    }
  }, [isOpen, schedule, dict]);

  // Esc and click-outside both close.
  React.useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    document.addEventListener('keydown', onKey);
    // Deferred so the click that opened the card doesn't immediately close it.
    const id = window.setTimeout(() => document.addEventListener('click', onClick), 0);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onClick);
      window.clearTimeout(id);
    };
  }, [isOpen, close]);

  if (!isOpen) return null;

  const rxText = locale === 'te' ? PRESCRIPTION_WA_TEXT_TE : PRESCRIPTION_WA_TEXT;
  const isOnline = status?.state === 'open' || status?.state === 'closing-soon';
  const note = replyNote.trim() || dict.whatsappHelper.replyNoteDefault;

  const chips: { label: string; message: string }[] = [
    { label: dict.whatsappHelper.chipOrder, message: rxText },
    { label: dict.whatsappHelper.chipTest, message: dict.whatsappHelper.msgTest },
    { label: dict.whatsappHelper.chipDoctor, message: dict.whatsappHelper.msgDoctor },
  ];

  return (
    <div id="wa-card" ref={ref} role="dialog" aria-label={dict.whatsappHelper.openHelper}>
      <button type="button" className="xbtn" onClick={close} aria-label={dict.whatsappHelper.close}>
        <X className="i" aria-hidden />
      </button>

      <span className={cn('open', !isOnline && 'shut')}>
        <i aria-hidden />
        {isOnline
          ? dict.whatsappHelper.online
          : dict.whatsappHelper.offlineAt.replace('{time}', nextOpen)}
      </span>
      <p className="hi">{dict.whatsappHelper.greeting}</p>
      <p className="nt">{note}</p>

      <div className="ch">
        {chips.map((chip) => (
          <a
            key={chip.label}
            href={whatsappLink(whatsapp, chip.message)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={close}
          >
            {chip.label}
            <ChevronRight className="i" aria-hidden />
          </a>
        ))}
      </div>

      <a
        className="btn teal sm"
        href={whatsappLink(whatsapp, dict.whatsappHelper.msgGeneric)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={close}
      >
        <WhatsAppGlyph className="wa" />
        {dict.whatsappHelper.startChat}
      </a>
    </div>
  );
}
