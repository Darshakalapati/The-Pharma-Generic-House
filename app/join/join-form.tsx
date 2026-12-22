'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { SHOP_PHONE, SHOP_PHONE_TEL } from '@/lib/constants';
import { joinLoyalty, type JoinResult } from './actions';

const MESSAGES: Record<Exclude<JoinResult, { ok: true }>['error'], string> = {
  invalidName: 'Please enter your name.',
  invalidPhone: 'Please enter a 10-digit mobile number.',
  exists:
    'This number already has a card. Ask us at the counter and we will send it to you on WhatsApp.',
  badReferrer: 'That invite code was not found. You can still get a card without it.',
  failed: 'Something went wrong. Please try again, or ask us at the counter.',
};

export function JoinForm({ refCode, badRef }: { refCode: string | null; badRef: boolean }) {
  const router = useRouter();
  const [name, setName] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [website, setWebsite] = React.useState('');
  const [error, setError] = React.useState<string | null>(
    badRef ? 'That invite link was not recognised. You can still get a card.' : null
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

  const field =
    'h-14 w-full rounded-xl border border-line bg-white px-4 text-[1.0625rem] text-ink placeholder:text-ink-faint focus:border-plum focus:outline-none focus:ring-2 focus:ring-plum/20';

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 shadow-soft">
      <label className="flex flex-col gap-1.5">
        <span className="text-[0.875rem] font-medium text-ink">Your name</span>
        <input
          className={field}
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
          required
          minLength={2}
          maxLength={80}
          placeholder="e.g. Ravi Kumar"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-[0.875rem] font-medium text-ink">Mobile number</span>
        <div className="flex">
          <span className="grid h-14 place-items-center rounded-l-xl border border-r-0 border-line bg-sand/60 px-3.5 text-[1.0625rem] text-ink-muted">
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
            placeholder="98850 67198"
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
        <p role="alert" className="rounded-xl bg-plum-tint px-4 py-3 text-[0.875rem] leading-snug text-plum-deep">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="inline-flex h-14 items-center justify-center gap-2 rounded-xl bg-plum text-[1.0625rem] font-medium text-bg active:bg-plum-deep disabled:opacity-60"
      >
        {busy && <Loader2 className="h-4 w-4 animate-spin" />} Get my card
      </button>
      <p className="text-center text-[0.8125rem] leading-relaxed text-ink-muted">
        Free. We use your number only for your card. Questions?{' '}
        <a href={`tel:${SHOP_PHONE_TEL}`} className="font-medium text-plum">
          {SHOP_PHONE}
        </a>
      </p>
    </form>
  );
}
