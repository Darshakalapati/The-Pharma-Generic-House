'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { BellRing, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { sendTestReminderAction } from '@/app/admin/(dashboard)/loyalty/actions';

/**
 * "Phone reminders" on a customer's staff page: whether any phone has
 * reminders on for this card, and a button to send a test notification so
 * staff can see it arrive while the customer is at the counter.
 */
export function LoyaltyTestReminder({ customerId, phones }: { customerId: string; phones: number }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  const send = async () => {
    setBusy(true);
    try {
      const res = await sendTestReminderAction(customerId);
      if (!res.ok) {
        toast.error('Could not send the test. Try again.');
      } else if (res.notSetUp) {
        toast.error('Notifications are not set up on this site yet.');
      } else if (res.phones === 0) {
        toast.message('No phone has reminders on for this card.');
        router.refresh();
      } else if (res.sent > 0) {
        toast.success(
          res.sent === 1
            ? 'Test sent. It should show on the phone within a minute.'
            : `Test sent to ${res.sent} phones. It should show within a minute.`
        );
        if (res.removed > 0) router.refresh();
      } else if (res.removed > 0) {
        toast.error('This phone has switched reminders off. Ask the customer to turn them on again from the card.');
        router.refresh();
      } else {
        toast.error('The test could not be delivered. Try again in a minute.');
      }
    } catch {
      toast.error('Could not send the test. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-6 rounded-2xl border border-brand-line bg-white p-5 shadow-soft">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <h2 className="font-serif text-lg font-semibold text-brand-ink">Phone reminders</h2>
          <p className="mt-1 text-sm text-brand-muted">
            {phones === 0
              ? 'Not turned on yet. Ask the customer to open the card on their phone and tap “Turn on reminders”.'
              : phones === 1
                ? 'On for 1 phone. Send a test to check it arrives.'
                : `On for ${phones} phones. Send a test to check it arrives.`}
          </p>
        </div>
        <Button variant="outline" size="sm" disabled={busy || phones === 0} onClick={send}>
          {busy ? <Loader2 className="animate-spin" /> : <BellRing />} Send test reminder
        </Button>
      </div>
    </section>
  );
}
