'use client';

import * as React from 'react';
import { Search } from 'lucide-react';
import { useT } from './i18n/language-provider';
import { cn } from '@/lib/utils';

/**
 * The mint panel at the top of the Medicines page: the page's opening words on
 * one side, the search field on the other. Once a category is open the words
 * step aside and the panel shrinks to the search field alone.
 */
export function ShelfTop({
  intro,
  compact = false,
  inputId,
  label,
  placeholder,
  value,
  onChange,
  onSubmit,
}: {
  intro?: React.ReactNode;
  compact?: boolean;
  inputId: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
}) {
  const { dict } = useT();
  return (
    <section className="panelw">
      <div className={cn('panel mint medtop', compact && 'compact')}>
        <div className="wrap">
          {!compact && intro ? <div className="in">{intro}</div> : null}
          <div className="find">
            <label htmlFor={inputId}>{label}</label>
            <form
              className="searchpill"
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                onSubmit?.();
              }}
            >
              <Search aria-hidden />
              <input
                id={inputId}
                type="search"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                autoComplete="off"
                enterKeyHint="search"
              />
              <button type="submit">{dict.fresh.search}</button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
