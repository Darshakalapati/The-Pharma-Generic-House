'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { SHOP_PHONE, SHOP_PHONE_TEL } from '@/lib/constants';
import { PRIMARY_BUTTON, TILE } from '@/components/loyalty/styles';
import { joinLoyalty, type JoinResult } from './actions';

export interface JoinStrings {
  name: string;
  namePlaceholder: string;
  mobile: string;
  mobilePlaceholder: string;
  submit: string;
  finePrint: string;
  badRefLink: string;
  errors: Record<Exclude<JoinResult, { ok: true }>['error'], string>;
}

export function JoinForm({
  refCode,
  badRef,
  strings,
}: {
  refCode: string | null;
  badRef: boolean;
  strings: JoinStrings;
}) {
  const MESSAGES = strings.errors;
  const router = useRouter();
  const [name, setName] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [website, setWebsite] = React.useState('');
  const [error, setError] = React.useState<string | null>(
    badRef ? strings.badRefLink : null
  );
  const [busy, setBusy] = React.useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await joinLoyalty({ name, phone, ref: refCode, website });
      if (res.ok) {
        router.push(`/card/${res.token}`);
        return;
      }
      setError(MESSAGES[res.error]);
    } catch {
      setError(MESSAGES.failed);
    }
    setBusy(false);
  };

  // The same fields as on the card itself: cream on the plum-tinted tile.
  const field =
    'h-14 w-full rounded-xl border border-plum-deep/25 bg-bg px-4 text-[1.0625rem] text-plum-deep placeholder:text-plum/60 focus:border-plum focus:outline-none focus:ring-2 focus:ring-plum/20';

  return (
    <form onSubmit={submit} className={`flex flex-col gap-4 ${TILE} p-5`}>
      <label className="flex flex-col gap-1.5">
        <span className="text-[0.875rem] font-medium text-plum-deep">{strings.name}</span>
        <input
          className={field}
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
          required
          minLength={2}
          maxLength={80}
          placeholder={strings.namePlaceholder}
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-[0.875rem] font-medium text-plum-deep">{strings.mobile}</span>
        <div className="flex">
          <span className="grid h-14 place-items-center rounded-l-xl border border-r-0 border-plum-deep/25 bg-bg px-3.5 text-[1.0625rem] text-plum">
            +91
          </span>
          <input
            className={`${field} rounded-l-none`}
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/[^\d\s]/g, ''))}
            inputMode="numeric"
            autoComplete="tel-national"
            required
            maxLength={12}
            placeholder={strings.mobilePlaceholder}
          />
        </div>
      </label>

      {/* Honeypot */}
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        className="absolute -left-[9999px] h-0 w-0 opacity-0"
        name="website"
      />

      {error && (
        <p role="alert" className="rounded-xl border border-plum-deep/25 bg-bg px-4 py-3 text-[0.875rem] leading-snug text-plum-deep">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className={PRIMARY_BUTTON}
      >
        {busy && <Loader2 className="h-4 w-4 animate-spin" />} {strings.submit}
      </button>
      <p className="text-center text-[0.8125rem] leading-relaxed text-plum">
        {strings.finePrint}{' '}
        <a href={`tel:${SHOP_PHONE_TEL}`} className="whitespace-nowrap font-semibold text-plum-deep">
          {SHOP_PHONE}
        </a>
      </p>
    </form>
  );
}
