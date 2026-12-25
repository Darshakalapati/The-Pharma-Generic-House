'use client';

import * as React from 'react';
import { useT } from './i18n/language-provider';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Store, Home } from 'lucide-react';
import { BookingModal, FieldError } from './booking-modal';
import { submitTestBooking } from '@/app/(public)/actions';
import { isValidPhoneIN, formatDate, dayOfWeek } from '@/lib/utils';
import type { MedicalTest } from '@/lib/types';

const formSchema = z.object({
  patient_name: z.string().min(2, 'nameRequired'),
  patient_phone: z.string().refine(isValidPhoneIN, 'invalidPhone'),
  patient_address: z.string().optional(),
  preferred_date: z.string().min(1, 'required'),
  collection_type: z.enum(['shop', 'home']),
  notes: z.string().optional(),
});
type FormValues = z.infer<typeof formSchema>;

export function TestBookingDialog({
  test,
  open,
  onOpenChange,
}: {
  test: MedicalTest | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const { dict } = useT();
  const [submitting, setSubmitting] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { collection_type: 'shop' },
  });

  React.useEffect(() => {
    if (!open) reset({ collection_type: 'shop' });
  }, [open, reset]);

  const collectionType = watch('collection_type');

  const dates = React.useMemo(() => {
    const out: { value: string; label: string }[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    for (let i = 0; i < 14; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      const dow = dayOfWeek(d);
      out.push({
        value: d.toISOString().slice(0, 10),
        label: `${formatDate(d)}${dow === 'Sun' ? ' · Test Day' : ''}`,
      });
    }
    return out;
  }, []);

  const submit = async (data: FormValues) => {
    if (!test) return;
    if (data.collection_type === 'home' && !data.patient_address?.trim()) {
      toast.error(dict.forms.addressRequired);
      return;
    }
    setSubmitting(true);
    try {
      const res = await submitTestBooking({
        test_id: test.id,
        patient_name: data.patient_name.trim(),
        patient_phone: data.patient_phone.trim(),
        patient_address: data.patient_address?.trim() || null,
        preferred_date: data.preferred_date,
        collection_type: data.collection_type,
        notes: data.notes || null,
      });
      if (!res.ok) throw new Error(res.error);
      toast.success("Test booking received. We'll confirm by WhatsApp.");
      reset();
      onOpenChange(false);
    } catch {
      toast.error(dict.forms.errorGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  if (!test) return null;

  return (
    <BookingModal
      open={open}
      onOpenChange={onOpenChange}
      eyebrow={dict.fresh.bookATest}
      title={test.name}
      subtitle={
        test.price == null || test.price === 0 ? dict.diagnostics.walkIn : undefined
      }
    >
      <form onSubmit={handleSubmit(submit)} noValidate>
        <div className="field">
          <span>{dict.forms.whereCollect}</span>
          <div className="seg">
            <button
              type="button"
              onClick={() => setValue('collection_type', 'shop')}
              aria-pressed={collectionType === 'shop'}
            >
              <Store className="i" aria-hidden />
              {dict.forms.atShop}
            </button>
            <button
              type="button"
              onClick={() => setValue('collection_type', 'home')}
              aria-pressed={collectionType === 'home'}
            >
              <Home className="i" aria-hidden />
              {dict.forms.homeCollection}
            </button>
          </div>
        </div>

        <label className="field" htmlFor="tb-name">
          {dict.forms.fullName}
          <input
            id="tb-name"
            autoComplete="name"
            placeholder={dict.forms.fullName}
            {...register('patient_name')}
          />
          <FieldError msg={errors.patient_name?.message} dict={dict} />
        </label>

        <div className="pair one">
          <label className="field" htmlFor="tb-phone">
            {dict.forms.phone}
            <input
              id="tb-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder={dict.forms.phonePlaceholder}
              {...register('patient_phone')}
            />
            <FieldError msg={errors.patient_phone?.message} dict={dict} />
          </label>
          <label className="field" htmlFor="tb-date">
            {dict.forms.date}
            <select id="tb-date" required {...register('preferred_date')}>
              <option value="">{dict.forms.pickDate}</option>
              {dates.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
            <FieldError msg={errors.preferred_date?.message} dict={dict} />
          </label>
        </div>

        {collectionType === 'home' && (
          <label className="field" htmlFor="tb-address">
            {dict.forms.homeAddress}
            <textarea
              id="tb-address"
              className="short"
              rows={2}
              placeholder={dict.forms.addressPlaceholder}
              {...register('patient_address')}
            />
          </label>
        )}

        <label className="field" htmlFor="tb-notes">
          {dict.forms.notes}
          <textarea
            id="tb-notes"
            className="short"
            rows={2}
            placeholder={dict.forms.notesPlaceholder}
            {...register('notes')}
          />
        </label>

        <div className="acts">
          <button
            type="button"
            className="btn soft"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            {dict.forms.cancel}
          </button>
          <button type="submit" className="btn teal" disabled={submitting}>
            {submitting ? dict.forms.sending : dict.diagnostics.bookTest}
          </button>
        </div>
      </form>
    </BookingModal>
  );
}
