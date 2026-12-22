// RESPONSIBILITY: Validates a newsletter mailto request using RHF/Zod; no subscription backend is assumed.
// FLOW: Footer form -> Zod validation -> user mail client request (not a confirmed subscription).
'use client';
import { useMemo } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import type { z } from 'zod';
import { PublicLandingNewsletterSchema } from '@/app/frontend_public/public_landing/landing_experience/schemas/PublicLandingNewsletterSchema';
import { LANDING_NEWSLETTER_DESTINATION } from '@/app/frontend_public/public_landing/landing_experience/constants/PublicLandingNavigationConstants';

type NewsletterValues = z.infer<typeof PublicLandingNewsletterSchema>;

/** Constructs an email handoff; a submitted email must never imply backend subscription success. */
export function usePublicLandingNewsletter() {
  const t = useTranslations('LANDING');
  const form = useForm<NewsletterValues>({ resolver: zodResolver(PublicLandingNewsletterSchema), defaultValues: { email: '' }, mode: 'onBlur' });
  const email = useWatch({ control: form.control, name: 'email' });
  const destination = LANDING_NEWSLETTER_DESTINATION;
  const mailtoHref = useMemo(
    () => destination ? `${destination}?subject=${encodeURIComponent(t('footer.newsletter.subject'))}&body=${encodeURIComponent(t('footer.newsletter.mailtoBody', { email }))}` : null,
    [destination, email, t],
  );
  const { errors } = form.formState;
  const handleSubmit = form.handleSubmit(
    (values) => {
      if (!destination) {
        form.setError('email', { type: 'manual', message: 'footer.newsletter.destinationUnavailable' });
        return;
      }
      const href = `${destination}?subject=${encodeURIComponent(t('footer.newsletter.subject'))}&body=${encodeURIComponent(t('footer.newsletter.mailtoBody', { email: values.email }))}`;
      const anchor = document.createElement('a');
      anchor.href = href;
      anchor.click();
    },
    (fieldErrors) => {
      if (!fieldErrors.email) return;
      form.setFocus('email');
      if (typeof document !== 'undefined') {
        document.getElementById('landing-newsletter-email')?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
      }
    },
  );
  return { form, email, errorMessage: errors.email?.message ?? '', handleSubmit, mailtoHref };
}
