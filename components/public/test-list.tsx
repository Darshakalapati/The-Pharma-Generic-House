'use client';

import * as React from 'react';
import { useT } from './i18n/language-provider';
import { FlaskConical, ArrowRight } from 'lucide-react';
import { TestBookingDialog } from './test-booking-dialog';
import type { MedicalTest } from '@/lib/types';

export function TestList({
  tests,
  openTestId,
}: {
  tests: MedicalTest[];
  /** From /tests?book=<id> — used by search results to jump straight in. */
  openTestId?: string;
}) {
  const { dict } = useT();
  const [active, setActive] = React.useState<MedicalTest | null>(null);

  React.useEffect(() => {
    if (!openTestId) return;
    const match = tests.find((t) => t.id === openTestId);
    if (match) setActive(match);
  }, [openTestId, tests]);

  if (tests.length === 0) {
    return <p className="panel mint nonebox">{dict.diagnostics.none}</p>;
  }

  return (
    <>
      <div className="tests">
        {tests.map((t) => (
          <article key={t.id} className="test">
            <div className="hd2">
              <span className="ico s">
                <FlaskConical className="i" aria-hidden />
              </span>
              <h3>{t.name}</h3>
            </div>
            {t.description && <p className="ds">{t.description}</p>}

            {/* Prices are deliberately not shown publicly — the shop confirms
                cost on WhatsApp. */}
            <div className="ft">
              {(t.price == null || t.price === 0) && <span>{dict.diagnostics.walkIn}</span>}
              <button type="button" onClick={() => setActive(t)}>
                {dict.diagnostics.bookTest}
                <ArrowRight className="i" aria-hidden />
              </button>
            </div>
          </article>
        ))}
      </div>

      <TestBookingDialog
        test={active}
        open={!!active}
        onOpenChange={(v) => !v && setActive(null)}
      />
    </>
  );
}
