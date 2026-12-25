'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Send } from 'lucide-react';
import { useT } from './i18n/language-provider';
import { submitContactMessage } from '@/app/(public)/actions';
import { isValidPhoneIN } from '@/lib/utils';

const formSchema = z.object({
  name: z.string().min(2, 'Please enter your full name'),
  phone: z.string().refine(isValidPhoneIN, 'Please enter a valid Indian phone number'),
  email: z
    .string()
    .optional()
    .refine((v) => !v || z.string().email().safeParse(v).success, 'Please enter a valid email'),
  message: z.string().min(5, 'Please write a message'),
});
type FormValues = z.infer<typeof formSchema>;

export function ContactForm() {
  const { dict } = useT();
  const [submitting, setSubmitting] = React.useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<FormValues>({ resolver: zodResolver(formSchema) });

  const submit = async (data: FormValues) => {
    setSubmitting(true);
    try {
      const res = await submitContactMessage({
        name: data.name.trim(),
        phone: data.phone.trim(),
        email: data.email?.trim() || null,
        message: data.message.trim(),
      });
      if (!res.ok) throw new Error(res.error);
      toast.success("Thank you. We'll be in touch shortly.");
      reset();
    } catch {
      toast.error(dict.forms.errorGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(submit)} noValidate>
      <div className="pair">
        <label className="field" htmlFor="ct-name">
          {dict.forms.name}
          <input
            id="ct-name"
            autoComplete="name"
            placeholder={dict.forms.fullName}
            {...register('name')}
            aria-invalid={errors.name ? true : undefined}
          />
          {errors.name && <span className="err">{errors.name.message}</span>}
        </label>
        <label className="field" htmlFor="ct-phone">
          {dict.forms.phone}
          <input
            id="ct-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder={dict.forms.phonePlaceholder}
            {...register('phone')}
            aria-invalid={errors.phone ? true : undefined}
          />
          {errors.phone && <span className="err">{errors.phone.message}</span>}
        </label>
      </div>

      <label className="field" htmlFor="ct-email">
        {dict.forms.emailOpt}
        <input
          id="ct-email"
          type="email"
          autoComplete="email"
          placeholder={dict.forms.emailPlaceholder}
          {...register('email')}
          aria-invalid={errors.email ? true : undefined}
        />
        {errors.email && <span className="err">{errors.email.message}</span>}
      </label>

      <label className="field" htmlFor="ct-message">
        {dict.forms.message}
        <textarea
          id="ct-message"
          rows={5}
          placeholder={dict.forms.messagePlaceholder}
          {...register('message')}
          aria-invalid={errors.message ? true : undefined}
        />
        {errors.message && <span className="err">{errors.message.message}</span>}
      </label>

      <div>
        <button type="submit" className="btn teal" disabled={submitting}>
          <Send className="i" aria-hidden />
          {submitting ? dict.forms.sending : dict.forms.sendMessage}
        </button>
      </div>
    </form>
  );
}
