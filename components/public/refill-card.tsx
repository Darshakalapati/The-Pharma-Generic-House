'use client';

import * as React from 'react';
import { Check, Loader2 } from 'lucide-react';
import { submitRefillReminder } from '@/app/(public)/actions';
import { HelperArt } from './helper-art';
import { useT } from './i18n/language-provider';

/** Today on the visitor's own calendar as YYYY-MM-DD, for the date field's limits. */
function localIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** "2027-01-17" → "17 January" (or "17 జనవరి"), without going through a time zone. */
function dayAndMonth(iso: string, locale: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat(locale === 'te' ? 'te-IN' : 'en-IN', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

/**
 * Refill reminder, on the home page under "What do you need today?".
 *
 * The card shows one button. Pressing it opens a short form: name, mobile
 * number, the day the medicines finish, and a box agreeing to be contacted.
 * The shop is told at once and again on the day it should call.
 */
export function RefillCard() {
  const { dict, locale } = useT();
  const copy = dict.helpers.refill;
  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [date, setDate] = React.useState('');
  const [agree, setAgree] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [done, setDone] = React.useState<string | null>(null);
  const honeypot = React.useRef<HTMLInputElement | null>(null);
  const nameField = React.useRef<HTMLInputElement | null>(null);

  // The form only exists after a press, so these are never part of the
  // server's HTML and cannot disagree with it.
  const today = localIso(new Date());
  const lastDay = React.useMemo(() => {
    const far = new Date();
    far.setDate(far.getDate() + 365);
    return localIso(far);
  }, []);

  React.useEffect(() => {
    if (open) nameField.current?.focus();
  }, [open]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;

    // Cheap checks so an obvious slip does not need a round trip. The server
    // checks everything again; these are not the checks that count.
    const cleanName = name.trim();
    if (cleanName.length < 2) return setError(copy.errName);
    if (phone.length !== 10) return setError(dict.callback.invalid);
    if (!date || date < today) return setError(copy.errDate);
    if (!agree) return setError(copy.errAgree);

    setError(null);
    setSubmitting(true);
    try {
      const res = await submitRefillReminder(
        { name: cleanName, phone, finishOn: date, agree: true, lang: locale === 'te' ? 'te' : 'en' },
        honeypot.current?.value
      );
      if (!res.ok || !res.remindOn) {
        setError(
          res.error === 'invalidPhone'
            ? dict.callback.invalid
            : res.error === 'invalidDate'
              ? copy.errDate
              : res.error === 'busy'
                ? copy.errBusy
                : copy.errGeneric
        );
        return;
      }
      setDone(
        res.soon
          ? copy.doneSoon.replace('{name}', cleanName)
          : copy.done.replace('{name}', cleanName).replace('{date}', dayAndMonth(res.remindOn, locale))
      );
    } catch {
      setError(copy.errGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="helper refill">
      <span className="art" aria-hidden>
        <HelperArt kind="refill" />
      </span>
      <div className="tx">
        <h2 className="ht">{copy.title}</h2>
        {done ? (
          <p className="ok" role="status">
            <Check className="i" aria-hidden />
            {done}
          </p>
        ) : (
          <>
            <p>{copy.body}</p>
            {!open ? (
              <button type="button" className="btn plum" onClick={() => setOpen(true)}>
                {copy.open}
              </button>
            ) : (
              <form onSubmit={submit} noValidate>
                <label className="field">
                  <span>{copy.name}</span>
                  <input
                    ref={nameField}
                    name="name"
                    autoComplete="name"
                    maxLength={120}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
                <div className="two">
                  <label className="field">
                    <span>{copy.phone}</span>
                    <input
                      name="phone"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      maxLength={10}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    />
                  </label>
                  <label className="field">
                    <span>{copy.date}</span>
                    <input
                      name="date"
                      type="date"
                      min={today}
                      max={lastDay}
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                    />
                  </label>
                </div>
                <label className="agree">
                  <input
                    name="agree"
                    type="checkbox"
                    checked={agree}
                    onChange={(e) => setAgree(e.target.checked)}
                  />
                  <span>{copy.agree}</span>
                </label>
                {/* Bots fill every field they find. A real visitor cannot see
                    or reach this one, so anything in it came from a script. */}
                <input
                  ref={honeypot}
                  type="text"
                  name="company"
                  tabIndex={-1}
                  aria-hidden
                  autoComplete="off"
                  className="trap"
                />
                {error && (
                  <p className="err" role="alert">
                    {error}
                  </p>
                )}
                <button type="submit" className="btn plum" disabled={submitting}>
                  {submitting && <Loader2 className="i spin" aria-hidden />}
                  {submitting ? copy.submitting : copy.submit}
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
