'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Edit, Loader2, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  deleteOffer,
  saveOffer,
  setOfferActive,
} from '@/app/admin/(dashboard)/loyalty/actions';
import type { LoyaltyOffer } from '@/lib/loyalty';

interface Draft {
  id?: string;
  title_en: string;
  title_te: string;
  body_en: string;
  body_te: string;
  ends_on: string;
  is_active: boolean;
}

const EMPTY: Draft = { title_en: '', title_te: '', body_en: '', body_te: '', ends_on: '', is_active: true };

function niceDate(iso: string): string {
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${iso}T00:00:00Z`)
  );
}

/**
 * Offers that appear on every member's loyalty card.
 * `today` is the shop's date (YYYY-MM-DD), passed from the server so "ended"
 * is judged in shop time rather than by this browser's clock.
 */
export function LoyaltyOffersManager({ offers, today }: { offers: LoyaltyOffer[]; today: string }) {
  const router = useRouter();
  const [draft, setDraft] = React.useState<Draft | null>(null);
  const [confirmDel, setConfirmDel] = React.useState<LoyaltyOffer | null>(null);
  const [busy, setBusy] = React.useState<string | null>(null);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => (d ? { ...d, [key]: value } : d));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setBusy('save');
    try {
      const res = await saveOffer(draft);
      if (res.ok) {
        toast.success(draft.id ? 'Offer updated.' : 'Offer added. It is on every card now.');
        setDraft(null);
        router.refresh();
      } else toast.error(res.error);
    } catch {
      toast.error('Could not save the offer.');
    } finally {
      setBusy(null);
    }
  };

  const toggle = async (o: LoyaltyOffer) => {
    setBusy(o.id);
    try {
      const res = await setOfferActive(o.id, !o.is_active);
      if (res.ok) {
        toast.success(o.is_active ? 'Offer taken off the cards.' : 'Offer is back on the cards.');
        router.refresh();
      } else toast.error(res.error);
    } catch {
      toast.error('Could not update.');
    } finally {
      setBusy(null);
    }
  };

  const doDelete = async () => {
    if (!confirmDel) return;
    setBusy(confirmDel.id);
    try {
      const res = await deleteOffer(confirmDel.id);
      if (res.ok) {
        toast.success('Offer deleted.');
        setConfirmDel(null);
        router.refresh();
      } else toast.error(res.error);
    } catch {
      toast.error('Could not delete.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <div className="rounded-xl bg-brand-cream-warm p-5 text-sm leading-relaxed text-brand-ink">
        <strong className="font-medium">How this works:</strong> every offer that is switched on shows
        on all members&apos; cards, with an &ldquo;Ask on WhatsApp&rdquo; button. Keep offers to
        wellness products, lab tests and honey — not discounts on prescription medicines. Add the
        Telugu text too; without it, Telugu readers see the English.
      </div>

      <div className="mb-5 mt-5 flex justify-end">
        <Button onClick={() => setDraft({ ...EMPTY })}>
          <Plus className="h-4 w-4" /> Add offer
        </Button>
      </div>

      {offers.length === 0 ? (
        <div className="surface-card p-10 text-center text-brand-muted">
          No offers yet. Click &quot;Add offer&quot; to put one on every card.
        </div>
      ) : (
        <ul className="surface-card divide-y divide-brand-line overflow-hidden">
          {offers.map((o) => {
            const ended = !!o.ends_on && o.ends_on < today;
            return (
              <li key={o.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-brand-ink">{o.title_en}</p>
                    {ended ? (
                      <Badge variant="muted">Ended</Badge>
                    ) : o.is_active ? (
                      <Badge variant="success">On cards</Badge>
                    ) : (
                      <Badge variant="muted">Off</Badge>
                    )}
                    {!o.title_te && <Badge variant="warning">No Telugu</Badge>}
                  </div>
                  {o.body_en && <p className="mt-1 line-clamp-2 text-xs text-brand-muted">{o.body_en}</p>}
                  <p className="mt-1 text-xs text-brand-muted">
                    {o.ends_on ? `Last day: ${niceDate(o.ends_on)}` : 'No end date'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={o.is_active}
                    onCheckedChange={() => toggle(o)}
                    disabled={busy !== null}
                    aria-label={o.is_active ? 'Take off the cards' : 'Put on the cards'}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setDraft({
                        id: o.id,
                        title_en: o.title_en,
                        title_te: o.title_te ?? '',
                        body_en: o.body_en ?? '',
                        body_te: o.body_te ?? '',
                        ends_on: o.ends_on ?? '',
                        is_active: o.is_active,
                      })
                    }
                  >
                    <Edit className="h-4 w-4" /> Edit
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setConfirmDel(o)} aria-label="Delete offer">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={draft !== null} onOpenChange={(open) => !open && setDraft(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{draft?.id ? 'Edit offer' : 'New offer'}</DialogTitle>
            <DialogDescription>Shown on every member&apos;s loyalty card.</DialogDescription>
          </DialogHeader>
          {draft && (
            <form onSubmit={save} className="grid gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="offer-title-en">Title (English)</Label>
                <Input
                  id="offer-title-en"
                  value={draft.title_en}
                  onChange={(e) => set('title_en', e.target.value)}
                  placeholder="e.g. Sankranti offer on Sreenidhi honey"
                  maxLength={80}
                  required
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="offer-body-en">Details (English)</Label>
                <Textarea
                  id="offer-body-en"
                  value={draft.body_en}
                  onChange={(e) => set('body_en', e.target.value)}
                  placeholder="One or two short lines."
                  maxLength={400}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="offer-title-te">Title (Telugu)</Label>
                <Input
                  id="offer-title-te"
                  lang="te"
                  value={draft.title_te}
                  onChange={(e) => set('title_te', e.target.value)}
                  maxLength={120}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="offer-body-te">Details (Telugu)</Label>
                <Textarea
                  id="offer-body-te"
                  lang="te"
                  value={draft.body_te}
                  onChange={(e) => set('body_te', e.target.value)}
                  maxLength={400}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="offer-ends">Last day (optional)</Label>
                <Input
                  id="offer-ends"
                  type="date"
                  value={draft.ends_on}
                  onChange={(e) => set('ends_on', e.target.value)}
                />
                <p className="text-xs text-brand-muted">
                  The offer comes off the cards by itself after this day. Leave empty to keep it until
                  you switch it off.
                </p>
              </div>
              <label className="flex items-center gap-3 text-sm text-brand-ink">
                <Switch checked={draft.is_active} onCheckedChange={(v) => set('is_active', v)} />
                Show on cards
              </label>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDraft(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={busy !== null}>
                  {busy === 'save' && <Loader2 className="h-4 w-4 animate-spin" />} Save offer
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={confirmDel !== null} onOpenChange={(open) => !open && setConfirmDel(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete this offer?</DialogTitle>
            <DialogDescription>
              &ldquo;{confirmDel?.title_en}&rdquo; will be removed from every card. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDel(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={doDelete} disabled={busy !== null}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
