'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Loader2, QrCode, Search, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LoyaltyScanner } from '@/components/admin/loyalty-scanner';
import {
  createCardForCustomer,
  idFromScan,
  searchCustomers,
  type CustomerHit,
} from '@/app/admin/(dashboard)/loyalty/actions';
import { formatPhone } from '@/lib/loyalty';

/**
 * The counter workflow: scan a card, or find a customer by phone / name /
 * friend code, or make a new card for someone at the counter.
 */
export function LoyaltyConsole() {
  const router = useRouter();
  const [scanning, setScanning] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const [hits, setHits] = React.useState<CustomerHit[] | null>(null);
  const [searching, setSearching] = React.useState(false);

  const onScan = React.useCallback(
    async (text: string) => {
      setScanning(false);
      const id = await idFromScan(text).catch(() => null);
      if (id) router.push(`/admin/loyalty/${id}`);
      else toast.error('That QR is not one of our loyalty cards.');
    },
    [router]
  );
  const closeScanner = React.useCallback(() => setScanning(false), []);

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim().length < 2) return;
    setSearching(true);
    try {
      const rows = await searchCustomers(query);
      setHits(rows);
      if (rows.length === 1) router.push(`/admin/loyalty/${rows[0].id}`);
    } catch {
      toast.error('Search failed.');
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="rounded-2xl border border-brand-line bg-white p-5 shadow-soft">
        <h2 className="font-serif text-lg font-semibold text-brand-ink">Serve a customer</h2>
        <Button className="mt-4 h-14 w-full text-base" onClick={() => setScanning(true)}>
          <QrCode /> Scan card
        </Button>

        <form onSubmit={search} className="mt-4 flex gap-2">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Phone, name or friend code"
            className="h-12"
            inputMode="search"
          />
          <Button type="submit" variant="outline" className="h-12 shrink-0" disabled={searching}>
            {searching ? <Loader2 className="animate-spin" /> : <Search />}
          </Button>
        </form>

        {hits && (
          <ul className="mt-3 divide-y divide-brand-line rounded-xl border border-brand-line">
            {hits.length === 0 && (
              <li className="px-4 py-3 text-sm text-brand-muted">No card found. Make one on the right.</li>
            )}
            {hits.map((h) => (
              <li key={h.id}>
                <Link
                  href={`/admin/loyalty/${h.id}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-brand-cream-warm"
                >
                  <span className="font-medium text-brand-ink">{h.name}</span>
                  <span className="text-brand-muted">
                    {formatPhone(h.phone)} · {h.referral_code}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <NewCardForm />

      {scanning && <LoyaltyScanner onResult={onScan} onClose={closeScanner} />}
    </div>
  );
}

function NewCardForm() {
  const router = useRouter();
  const [name, setName] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [referrer, setReferrer] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await createCardForCustomer({ name, phone, referrer });
      if (res.ok) {
        toast.success('Card made. Send it on WhatsApp from the next screen.');
        router.push(`/admin/loyalty/${res.id}?new=1`);
        return;
      }
      if (res.error.startsWith('exists')) {
        const id = res.error.split(':')[1];
        toast.error('This number already has a card.', {
          action: id ? { label: 'Open it', onClick: () => router.push(`/admin/loyalty/${id}`) } : undefined,
        });
      } else if (res.error === 'badReferrer') {
        toast.error('No card found for that friend code or phone.');
      } else if (res.error === 'invalidPhone') {
        toast.error('Enter a 10-digit mobile number.');
      } else if (res.error === 'invalidName') {
        toast.error('Enter the customer’s name.');
      } else {
        toast.error('Could not make the card.');
      }
    } catch {
      toast.error('Could not make the card.');
    }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="rounded-2xl border border-brand-line bg-white p-5 shadow-soft">
      <h2 className="font-serif text-lg font-semibold text-brand-ink">New card</h2>
      <p className="mt-1 text-sm text-brand-muted">
        For a customer at the counter. You can send the card to them on WhatsApp next.
      </p>
      <div className="mt-4 grid gap-3">
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Customer name" className="h-12" required />
        <Input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Mobile number"
          inputMode="numeric"
          className="h-12"
          required
        />
        <Input
          value={referrer}
          onChange={(e) => setReferrer(e.target.value)}
          placeholder="Invited by (friend code or phone) — optional"
          className="h-12"
        />
        <Button type="submit" variant="accent" className="h-12" disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : <UserPlus />} Make card
        </Button>
      </div>
    </form>
  );
}
