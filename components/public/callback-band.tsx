'use client';

import * as React from 'react';
import { Phone } from 'lucide-react';
import { CallbackForm } from './callback-form';
import { Rise } from '@/components/public/motion/scroll-reveal';
import { useT } from './i18n/language-provider';
import { telLink, cn } from '@/lib/utils';
import type { Schedule } from '@/lib/hours';

/** "Order medicines on call": the phone number, or leave yours and be called back. */
export function CallbackBand({
  phone,
  schedule,
  tone = 'mint',
  className,
}: {
  phone: string;
  schedule: Schedule;
  tone?: 'mint' | 'lilac';
  className?: string;
}) {
  const { dict } = useT();

  // The sentence carries the number in the middle; split it so the number can be a link.
  const [before, after] = dict.callback.sub.split('{phone}');

  return (
    <Rise as="section" className={cn('panelw', className)}>
      <div className={cn('panel s-callback', tone)}>
        <div className="wrap cbband">
          <div className="who">
            <span className="ico">
              <Phone className="i" aria-hidden />
            </span>
            <div>
              <h2 className="h3">{dict.callback.heading}</h2>
              <p>
                {before}
                <a href={telLink(phone)} className="num">
                  {phone}
                </a>
                {after}
              </p>
            </div>
          </div>

          <CallbackForm source="band" schedule={schedule} layout="inline" tone={tone} />
        </div>
      </div>
    </Rise>
  );
}
