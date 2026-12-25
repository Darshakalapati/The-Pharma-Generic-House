'use client';

import * as React from 'react';
import { getMapsUrl, SHOP_ADDRESS } from '@/lib/constants';
import { cn } from '@/lib/utils';
import type { Faq } from '@/lib/types';
import type { Locale } from '@/lib/i18n/types';

/**
 * One question open at a time, with a real height transition.
 *
 * Heights are measured from the content rather than animated to `auto`, which
 * CSS cannot interpolate — so the panel opens smoothly at any answer length.
 */
export function FaqAccordion({ faqs, locale }: { faqs: Faq[]; locale: Locale }) {
  // One answer open at a time; the first is open on arrival so the list never
  // looks like a wall of closed doors.
  const [openId, setOpenId] = React.useState<string | null>(faqs[0]?.id ?? null);

  return (
    <div className="faq">
      {faqs.map((faq) => {
        const isOpen = openId === faq.id;
        const question = (locale === 'te' && faq.question_te?.trim()) || faq.question;
        const answer = (locale === 'te' && faq.answer_te?.trim()) || faq.answer;

        return (
          <div key={faq.id} className={cn('qa', isOpen && 'on')}>
            <button
              type="button"
              onClick={() => setOpenId(isOpen ? null : faq.id)}
              aria-expanded={isOpen}
            >
              <span>{question}</span>
              <span className="pm" aria-hidden>
                +
              </span>
            </button>
            <AnswerPanel open={isOpen}>
              <p>
                <AnswerText text={answer} />
              </p>
            </AnswerPanel>
          </div>
        );
      })}
    </div>
  );
}

function AnswerPanel({ open, children }: { open: boolean; children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const [height, setHeight] = React.useState(0);

  React.useEffect(() => {
    if (!ref.current) return;
    const measure = () => setHeight(ref.current?.scrollHeight ?? 0);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [children]);

  return (
    <div
      className="ans"
      style={{ height: open ? height : 0, opacity: open ? 1 : 0 }}
    >
      <div ref={ref}>{children}</div>
    </div>
  );
}

/** Turns the shop address inside an answer into a Maps link. */
function AnswerText({ text }: { text: string }) {
  const idx = text.indexOf(SHOP_ADDRESS);
  if (idx < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <a
        href={getMapsUrl(SHOP_ADDRESS)}
        target="_blank"
        rel="noopener noreferrer"
        className="ul"
      >
        {SHOP_ADDRESS}
      </a>
      {text.slice(idx + SHOP_ADDRESS.length)}
    </>
  );
}
