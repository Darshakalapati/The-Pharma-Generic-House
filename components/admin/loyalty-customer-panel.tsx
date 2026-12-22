'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { CheckCircle2, Copy, ExternalLink, Gift, Loader2, MessageCircle, Undo2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  recordVisitAction,
  redeemRewardAction,
  undoVisitAction,
  unredeemRewardAction,
} from '@/app/admin/(dashboard)/loyalty/actions';
import {
  LOYALTY_DISCOUNT_PERCENT,
  STREAK_MONTHS,
  type CardStatus,
  type LoyaltyReward,
} from '@/lib/loyalty';
import { formatDateTime } from '@/lib/utils';
import { cn } from '@/lib/utils';

export function LoyaltyCustomerPanel({
  customerId,
  customerFirstName,
  phoneConfirmed,
  status,
  rewards,
  sendLink,
  cardUrl,
  justCreated,
}: {
  customerId: string;
  customerFirstName: string;
  phoneConfirmed: boolean;
  status: CardStatus;
  rewards: LoyaltyReward[];
  sendLink: string;
  cardUrl: string;
  justCreated: boolean;
}) {
  const router = useRouter();
  const [confirmed, setConfirmed] = React.useState(false);
  const [busy, setBusy] = React.useState<string | null>(null);

  const needsConfirm = !phoneConfirmed;
  const done = status.state === 'done';
  const discount = status.thisMonthDiscount;

  const run = async (key: string, fn: () => Promise<{ ok: true } | { ok: false; error: string }>, ok: string) => {
    setBusy(key);
    try {
      const res = await fn();
      if (res.ok) {
        toast.success(ok);
        router.refresh();
      } else if (res.error === 'confirmPhone') {
        toast.error('Tick the box to confirm the mobile number first.');
      } else {
        toast.error('Could not save. Try again.');
      }
    } catch {
      toast.error('Could not save. Try again.');
    } finally {
      setBusy(null);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(cardUrl);
      toast.success('Card link copied.');
    } catch {
      toast.error('Could not copy.');
    }
  };

  const available = rewards.filter((r) => r.status === 'available');
  const used = rewards.filter((r) => r.status === 'redeemed');

  return (
    <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
      {/* This month */}
      <section
        className={cn(
          'rounded-2xl border bg-white p-5 shadow-soft',
          discount > 0 ? 'border-brand-teal' : 'border-brand-line'
        )}
      >
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">This month</p>

        {discount > 0 && (
          <div className="mt-3 rounded-xl bg-brand-teal px-4 py-3 text-white">
            <p className="font-serif text-2xl font-semibold">{LOYALTY_DISCOUNT_PERCENT}% off the whole bill</p>
            <p className="text-sm text-white/85">
              Month {status.thisMonthPosition} — {customerFirstName} completed {STREAK_MONTHS} months in a row.
            </p>
          </div>
        )}

        {done ? (
          <div className="mt-4">
            <p className="flex items-center gap-2 text-lg font-semibold text-brand-ink">
              <CheckCircle2 className="h-5 w-5 text-brand-teal" /> Month {status.thisMonthPosition} recorded
            </p>
            <p className="mt-1 text-sm text-brand-muted">
              {status.thisMonthPosition < STREAK_MONTHS
                ? `${STREAK_MONTHS - status.thisMonthPosition} more months to the 50% months.`
                : status.thisMonthPosition === STREAK_MONTHS
                  ? 'Next month is 50% off.'
                  : 'Extra purchases this month are 50% off too.'}
            </p>
            <Button
              variant="ghost"
              size="sm"
              className="mt-3"
              disabled={busy !== null}
              onClick={() =>
                run('undo', async () => {
                  const r = await undoVisitAction(customerId);
                  if (r.ok && 'bonusKept' in r && r.bonusKept) {
                    toast.message('The friend reward was already used, so it stays.');
                  }
                  return r;
                }, 'This month’s visit was removed.')
              }
            >
              <Undo2 /> Undo this month
            </Button>
          </div>
        ) : (
          <div className="mt-4">
            <p className="text-sm text-brand-muted">
              {status.state === 'due'
                ? `Visited last month. Today counts as month ${status.thisMonthPosition}.`
                : status.streakBroken
                  ? 'A month was missed, so today starts again at month 1.'
                  : 'First visit — today counts as month 1.'}
            </p>

            {needsConfirm && (
              <label className="mt-4 flex items-start gap-3 rounded-xl bg-brand-cream-warm p-3 text-sm text-brand-ink">
                <input
                  type="checkbox"
                  className="mt-0.5 h-5 w-5 accent-[#6B2C5F]"
                  checked={confirmed}
                  onChange={(e) => setConfirmed(e.target.checked)}
                />
                <span>I&apos;ve checked this is the customer&apos;s own mobile number.</span>
              </label>
            )}

            <Button
              className="mt-4 h-14 w-full text-base"
              disabled={busy !== null || (needsConfirm && !confirmed)}
              onClick={() =>
                run(
                  'visit',
                  () => recordVisitAction(customerId, confirmed),
                  discount > 0 ? `Recorded — give ${LOYALTY_DISCOUNT_PERCENT}% off.` : 'Visit recorded.'
                )
              }
            >
              {busy === 'visit' ? <Loader2 className="animate-spin" /> : <CheckCircle2 />}
              Record month {status.thisMonthPosition}
            </Button>
          </div>
        )}
      </section>

      {/* Send + rewards */}
      <div className="flex flex-col gap-6">
        <section
          className={cn(
            'rounded-2xl border bg-white p-5 shadow-soft',
            justCreated ? 'border-brand-purple' : 'border-brand-line'
          )}
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">Their card</p>
          {justCreated && (
            <p className="mt-2 text-sm text-brand-ink">Card made. Send it to {customerFirstName} now.</p>
          )}
          <Button asChild variant="whatsapp" className="mt-3 h-12 w-full">
            <a href={sendLink} target="_blank" rel="noopener noreferrer">
              <MessageCircle /> Send card on WhatsApp
            </a>
          </Button>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" onClick={copy}>
              <Copy /> Copy link
            </Button>
            <Button asChild variant="outline" size="sm">
              <a href={cardUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink /> Open card
              </a>
            </Button>
          </div>
        </section>

        <section className="rounded-2xl border border-brand-line bg-white p-5 shadow-soft">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">Protein powder rewards</p>
          {available.length === 0 && used.length === 0 && (
            <p className="mt-2 text-sm text-brand-muted">None yet.</p>
          )}
          <ul className="mt-3 space-y-2">
            {available.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 rounded-xl bg-brand-teal/10 p-3">
                <span className="flex items-center gap-2 text-sm font-medium text-brand-ink">
                  <Gift className="h-4 w-4 text-brand-teal-deep" />
                  {r.percent}% off one protein powder
                  <span className="font-normal text-brand-muted">
                    {r.kind === 'friend_welcome' ? '(welcome)' : '(invited a friend)'}
                  </span>
                </span>
                <Button
                  size="sm"
                  variant="accent"
                  disabled={busy !== null || (needsConfirm && !confirmed)}
                  onClick={() =>
                    run(`r-${r.id}`, () => redeemRewardAction(customerId, r.id, confirmed), 'Reward used.')
                  }
                >
                  {busy === `r-${r.id}` ? <Loader2 className="animate-spin" /> : null} Use now
                </Button>
              </li>
            ))}
            {used.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 rounded-xl border border-brand-line p-3 text-sm text-brand-muted">
                <span>
                  {r.percent}% protein powder — used {r.redeemed_at ? formatDateTime(r.redeemed_at) : ''}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busy !== null}
                  onClick={() => run(`u-${r.id}`, () => unredeemRewardAction(customerId, r.id), 'Reward is available again.')}
                >
                  <Undo2 /> Undo
                </Button>
              </li>
            ))}
          </ul>
          {available.length > 0 && needsConfirm && (
            <p className="mt-2 text-xs text-brand-muted">Tick the mobile-number box on the left first.</p>
          )}
        </section>
      </div>
    </div>
  );
}
