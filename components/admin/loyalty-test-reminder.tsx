'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { BellRing, Loader2, MessageCircle, PackageCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { sendOrderReadyAction, sendTestReminderAction } from '@/app/admin/(dashboard)/loyalty/actions';

type Kind = 'test' | 'ready';

/**
 * Messages to the customer's phone, on their staff page:
 *
 * - "Order is ready": tells the customer their medicines are packed. Goes to
 *   the phone as a notification when reminders are on for the card, and is
 *   always available as a WhatsApp message.
 * - "Phone reminders": whether reminders are on, and a test notification so
 *   staff can see it arrive while the customer is at the counter.
 */
export function LoyaltyTestReminder({
  customerId,
  phones,
  readyLink,
}: {
  customerId: string;
  phones: number;
  /** wa.me link with the "your medicines are ready" message filled in. */
  readyLink: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState<Kind | null>(null);

  const send = async (kind: Kind) => {
    setBusy(kind);
    try {
      const res = await (kind === 'ready' ? sendOrderReadyAction(customerId) : sendTestReminderAction(customerId));
      if (!res.ok) {
        toast.error('Could not send. Try again.');
      } else if (res.notSetUp) {
        toast.error('Notifications are not set up on this site yet.');
      } else if (res.phones === 0) {
        toast.message('No phone has reminders on for this card. Use WhatsApp instead.');
        router.refresh();
      } else if (res.sent > 0) {
        const where = res.sent === 1 ? 'the phone' : `${res.sent} phones`;
        toast.success(
          kind === 'ready'
            ? `"Order is ready" sent to ${where}.`
            : `Test sent to ${where}. It should show within a minute.`
        );
        if (res.removed > 0) router.refresh();
      } else if (res.removed > 0) {
        toast.error('This phone has switched reminders off. Use WhatsApp, and ask the customer to turn them on again from the card.');
        router.refresh();
      } else {
        toast.error('Could not be delivered. Try again in a minute, or use WhatsApp.');
      }
    } catch {
      toast.error('Could not send. Try again.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="mt-6 rounded-2xl border border-brand-line bg-white p-5 shadow-soft">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <h2 className="font-serif text-lg font-semibold text-brand-ink">Order is ready</h2>
          <p className="mt-1 text-sm text-brand-muted">
            Tell the customer their medicines are packed and ready to collect.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="accent" size="sm" disabled={busy !== null || phones === 0} onClick={() => send('ready')}>
            {busy === 'ready' ? <Loader2 className="animate-spin" /> : <PackageCheck />} Notify phone
          </Button>
          <a
            href={readyLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#25D366] px-3 text-xs font-medium text-white hover:bg-[#1ebe5b]"
          >
            <MessageCircle className="h-4 w-4" /> WhatsApp
          </a>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-brand-line pt-5">
        <div className="min-w-0">
          <h2 className="font-serif text-lg font-semibold text-brand-ink">Phone reminders</h2>
          <p className="mt-1 text-sm text-brand-muted">
            {phones === 0
              ? 'Not turned on yet, so “Notify phone” is off. Ask the customer to open the card on their phone and tap “Turn on reminders”.'
              : phones === 1
                ? 'On for 1 phone. Send a test to check it arrives.'
                : `On for ${phones} phones. Send a test to check it arrives.`}
          </p>
        </div>
        <Button variant="outline" size="sm" disabled={busy !== null || phones === 0} onClick={() => send('test')}>
          {busy === 'test' ? <Loader2 className="animate-spin" /> : <BellRing />} Send test reminder
        </Button>
      </div>
    </section>
  );
}
