'use client';
import { useT } from './i18n/language-provider';

import * as React from 'react';
import type { Dictionary } from '@/lib/i18n/types';
import { X } from 'lucide-react';

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  eyebrow?: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Booking dialog. Centered modal on desktop, bottom-sheet on mobile.
 * Background: white, rounded-2xl, soft shadow, friendly padding.
 */
export function BookingModal({
  open,
  onOpenChange,
  eyebrow,
  title,
  subtitle,
  children,
}: Props) {
  const { dict } = useT();
  React.useEffect(() => {
    if (open) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onOpenChange]);

  if (!open) return null;

  return (
    <>
      <div className="shade" aria-hidden onClick={() => onOpenChange(false)} />
      <div className="modal">
        <div className="sheet" role="dialog" aria-modal="true">
          <button
            type="button"
            className="xbtn"
            onClick={() => onOpenChange(false)}
            aria-label={dict.doctors.closeAria}
          >
            <X className="i" aria-hidden />
          </button>
          {eyebrow && <p className="kick">{eyebrow}</p>}
          <h2>{title}</h2>
          {subtitle && <p className="sub">{subtitle}</p>}
          {children}
        </div>
      </div>
    </>
  );
}

export function FieldError({ msg, dict }: { msg?: string; dict?: Dictionary }) {
  if (!msg) return null;
  const forms = dict?.forms as Record<string, string> | undefined;
  const text = forms && msg in forms ? forms[msg] : msg;
  return <span className="err">{text}</span>;
}
