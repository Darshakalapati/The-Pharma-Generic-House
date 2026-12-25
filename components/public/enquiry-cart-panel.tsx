'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { X, ShoppingBag, Send, Package, Plus, Minus } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { useEnquiryCart } from './enquiry-cart-context';
import { submitEnquiry } from '@/app/(public)/actions';
import { whatsappLink, isValidPhoneIN } from '@/lib/utils';
import { WhatsAppGlyph } from './whatsapp-glyph';
import { useT } from './i18n/language-provider';

const formSchema = z.object({
  name: z.string().min(2, 'Please enter your full name'),
  phone: z.string().refine(isValidPhoneIN, 'Please enter a valid Indian phone number'),
});
type FormValues = z.infer<typeof formSchema>;

interface Props {
  whatsappNumber: string;
  reservationEnabled: boolean;
}

export function EnquiryCartPanel({ whatsappNumber, reservationEnabled }: Props) {
  const { items, open, setOpen, count, setQty, remove, clear, addPulse } = useEnquiryCart();
  const { dict } = useT();
  const reduced = useReducedMotion();
  const [submitting, setSubmitting] = React.useState(false);
  const [showForm, setShowForm] = React.useState(false);
  const [submitMode, setSubmitMode] = React.useState<'submit' | 'reserve'>('submit');

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<FormValues>({ resolver: zodResolver(formSchema) });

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
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  const buildWhatsAppMessage = () => {
    const lines = [
      `Hello, I'd like to enquire about the following from The Pharma Generic House:`,
      '',
      ...items.map((i, idx) => `${idx + 1}. ${i.product_name} — qty ${i.quantity}`),
      '',
      'Please confirm availability.',
    ];
    return lines.join('\n');
  };

  const handleWhatsApp = () => {
    if (items.length === 0) return;
    window.open(whatsappLink(whatsappNumber, buildWhatsAppMessage()), '_blank');
  };

  const onSubmit = async (data: FormValues) => {
    if (items.length === 0) return;
    setSubmitting(true);
    try {
      const res = await submitEnquiry({
        customer_name: data.name.trim(),
        customer_phone: data.phone.trim(),
        items: items.map((i) => ({
          product_id: i.product_id,
          product_name: i.product_name,
          quantity: i.quantity,
        })),
        notes: submitMode === 'reserve' ? 'Reservation for pickup' : null,
      });
      if (!res.ok) throw new Error(res.error);
      toast.success(
        submitMode === 'reserve'
          ? "Items reserved. We'll WhatsApp to confirm pickup."
          : "Enquiry sent. We'll be in touch on WhatsApp shortly."
      );
      clear();
      reset();
      setShowForm(false);
      setOpen(false);
    } catch {
      toast.error(dict.forms.errorGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  const ready = (count === 1 ? dict.fresh.itemReadyOne : dict.fresh.itemReadyMany).replace(
    '{n}',
    String(count)
  );

  return (
    <>
      {/* Floating trigger: only once something has been added */}
      {count > 0 && (
        <motion.button
          id="enq-btn"
          type="button"
          onClick={() => setOpen(true)}
          aria-label={dict.cart.openAria}
          /* Keyed on the pulse counter so every add() replays the animation,
             even when the count itself did not change. */
          key={reduced ? 'trigger' : `trigger-${addPulse}`}
          initial={false}
          animate={reduced ? undefined : { scale: [1, 1.15, 1] }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
        >
          <ShoppingBag className="i" aria-hidden />
          <span>{dict.cart.enquiry}</span>
          <motion.b
            key={reduced ? 'badge' : `badge-${addPulse}`}
            initial={false}
            animate={reduced ? undefined : { scale: [1, 1.25, 1] }}
            transition={{ duration: 0.3, ease: 'easeOut', delay: 0.05 }}
          >
            {count}
          </motion.b>
        </motion.button>
      )}

      {open && (
        <>
          <div className="shade" aria-hidden onClick={() => setOpen(false)} />
          <aside id="enq" role="dialog" aria-modal="true" aria-label={dict.cart.yourEnquiryAria}>
            <div className="hd4">
              <div>
                <b>{dict.cart.yourEnquiry}</b>
                <small>{count === 0 ? dict.cart.noItems : ready}</small>
              </div>
              <button
                type="button"
                className="xbtn"
                style={{ position: 'static' }}
                onClick={() => setOpen(false)}
                aria-label={dict.cart.closeAria}
              >
                <X className="i" aria-hidden />
              </button>
            </div>

            {items.length === 0 ? (
              <div className="none">
                <ShoppingBag className="i" aria-hidden />
                <p>
                  {dict.cart.empty}
                  <br />
                  {dict.cart.addFromProducts}
                </p>
              </div>
            ) : (
              <ul>
                {items.map((it) => (
                  <li key={it.product_id}>
                    <span className="n">{it.product_name}</span>
                    <span className="qty">
                      <button
                        type="button"
                        aria-label={dict.cart.decreaseAria}
                        onClick={() => setQty(it.product_id, it.quantity - 1)}
                      >
                        <Minus className="i" aria-hidden />
                      </button>
                      {it.quantity}
                      <button
                        type="button"
                        aria-label={dict.cart.increaseAria}
                        onClick={() => setQty(it.product_id, it.quantity + 1)}
                      >
                        <Plus className="i" aria-hidden />
                      </button>
                    </span>
                    <button
                      type="button"
                      className="rm"
                      aria-label={dict.cart.removeAria}
                      onClick={() => remove(it.product_id)}
                    >
                      <X className="i" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {items.length > 0 && (
              <div className="act">
                {showForm ? (
                  <form onSubmit={handleSubmit(onSubmit)} noValidate>
                    <label className="field" htmlFor="enq-name">
                      {dict.forms.name}
                      <input
                        id="enq-name"
                        autoComplete="name"
                        {...register('name')}
                        placeholder={dict.forms.fullName}
                        aria-invalid={errors.name ? true : undefined}
                      />
                      {errors.name && <span className="err">{errors.name.message}</span>}
                    </label>
                    <label className="field" htmlFor="enq-phone">
                      {dict.forms.phone}
                      <input
                        id="enq-phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        {...register('phone')}
                        placeholder={dict.forms.phonePlaceholder}
                        aria-invalid={errors.phone ? true : undefined}
                      />
                      {errors.phone && <span className="err">{errors.phone.message}</span>}
                    </label>
                    <div className="two">
                      <button
                        type="button"
                        className="btn soft"
                        onClick={() => setShowForm(false)}
                        disabled={submitting}
                      >
                        {dict.fresh.back}
                      </button>
                      <button type="submit" className="btn plum" disabled={submitting}>
                        {submitting
                          ? dict.forms.sending
                          : submitMode === 'reserve'
                            ? dict.fresh.reserveShort
                            : dict.cart.submitEnquiry}
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <button type="button" className="btn teal" onClick={handleWhatsApp}>
                      <WhatsAppGlyph className="wa" />
                      {dict.cart.sendWhatsApp}
                    </button>
                    <button
                      type="button"
                      className="btn soft"
                      onClick={() => {
                        setSubmitMode('submit');
                        setShowForm(true);
                      }}
                    >
                      <Send className="i" aria-hidden />
                      {dict.cart.submitEnquiry}
                    </button>
                    {reservationEnabled && (
                      <button
                        type="button"
                        className="btn plum"
                        onClick={() => {
                          setSubmitMode('reserve');
                          setShowForm(true);
                        }}
                      >
                        <Package className="i" aria-hidden />
                        {dict.cart.reserve}
                      </button>
                    )}
                  </>
                )}
              </div>
            )}
          </aside>
        </>
      )}
    </>
  );
}
