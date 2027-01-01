// RESPONSIBILITY: Owns Contact form state, validation, mutation lifecycle, idempotent retry, and dirty-state protection.
// DATA FLOW: Form → RHF/Zod → API client → canonical backend response → user-visible success/error.
'use client';

import { useCallback, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useMutation } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createPublicLandingContactMessage } from '@/app/frontend_public/public_landing/landing_contact/api/PublicLandingContactApi';
import { PublicLandingContactSchema } from '@/app/frontend_public/public_landing/landing_contact/schemas/PublicLandingContactSchema';
import { EMPTY_LANDING_CONTACT_FORM } from '@/app/frontend_public/public_landing/landing_contact/constants/PublicLandingContactFormConstants';
import { LANDING_API_ERROR_CODES } from '@/app/frontend_public/public_landing/landing_contact/constants/PublicLandingContactApiErrorConstants';
import { PublicLandingApiRequestError } from '@/app/frontend_public/public_landing/landing_contact/types/PublicLandingContactTypes';
import { usePublicLandingUnsavedChangesGuard } from '@/app/frontend_public/public_landing/landing_contact/hooks/usePublicLandingContactUnsavedChangesGuard';
import type { PublicLandingContactFormValues } from '@/app/frontend_public/public_landing/landing_contact/types/PublicLandingContactTypes';

/** Orchestrates the contact workflow without rendering JSX.
 * @dependencies RHF, Zod, TanStack Query mutation state, PublicLanding contact API, translations, and dirty-form guard.
 * @edge-case One idempotency key is generated per valid submit intent and reused for retry; it resets only after success or explicit start-new.
 */
export function usePublicLandingContactForm() {
  const t = useTranslations('LANDING');
  const [lastIntent, setLastIntent] = useState<{ values: PublicLandingContactFormValues; idempotencyKey: string } | null>(null);
  const form = useForm<PublicLandingContactFormValues>({ defaultValues: EMPTY_LANDING_CONTACT_FORM, resolver: zodResolver(PublicLandingContactSchema), mode: 'onBlur', reValidateMode: 'onChange' });
  const currentValues = useWatch({ control: form.control });
  const mutation = useMutation({
    mutationFn: ({ values, idempotencyKey }: { values: PublicLandingContactFormValues; idempotencyKey: string }) => createPublicLandingContactMessage(values, idempotencyKey),
    onSuccess: () => { setLastIntent(null); },
    onError: (mutationError: unknown) => {
      // Only trusted field identifiers map to RHF; do not translate arbitrary backend messages.
      if (!(mutationError instanceof PublicLandingApiRequestError) || !mutationError.validationErrors?.length) return;
      for (const issue of mutationError.validationErrors) {
        if (['name', 'email', 'message'].includes(issue.field)) {
          form.setError(issue.field as keyof PublicLandingContactFormValues, { type: 'server', message: issue.message });
        }
      }
    },
  });

  const { isDirty, errors } = form.formState;
  const navigationGuard = usePublicLandingUnsavedChangesGuard(isDirty && !mutation.isPending && !mutation.isSuccess);

  const submit = form.handleSubmit(
    (values) => {
      if (mutation.isPending) return;
      const sameIntent = lastIntent !== null
        && JSON.stringify(lastIntent.values) === JSON.stringify(values);
      const idempotencyKey = sameIntent ? lastIntent.idempotencyKey : crypto.randomUUID();
      const nextIntent = { values: { ...values }, idempotencyKey };
      setLastIntent(nextIntent);
      mutation.mutate(nextIntent);
    },
    (fieldErrors) => {
      const orderedFields: (keyof PublicLandingContactFormValues)[] = ['name', 'email', 'message'];
      const firstInvalid = orderedFields.find((field) => Boolean(fieldErrors[field]));
      if (!firstInvalid) return;
      form.setFocus(firstInvalid);
      if (typeof document !== 'undefined') {
        const element = document.getElementById(`landing-contact-${firstInvalid}`);
        element?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
      }
    },
  );

  const retry = useCallback(() => {
    if (mutation.isPending || !lastIntent) return;
    mutation.mutate(lastIntent);
  }, [lastIntent, mutation]);

  const startNewMessage = useCallback(() => {
    mutation.reset(); setLastIntent(null); form.reset(EMPTY_LANDING_CONTACT_FORM);
  }, [form, mutation]);

  const canRetry = mutation.isError
    && lastIntent !== null
    && JSON.stringify(lastIntent.values) === JSON.stringify(currentValues);
  const error = mutation.error instanceof PublicLandingApiRequestError ? mutation.error : undefined;
  const errorMessage = error?.isBackendMessage
    ? error.message
    : error?.errorCode === LANDING_API_ERROR_CODES.INVALID_RESPONSE
      ? t('errors.invalidResponse')
      : error
        ? t('errors.contactRequestFailed')
        : '';

  return { form, errors, navigationGuard, submit, retry, canRetry, startNewMessage, isSubmitting: mutation.isPending, isSuccess: mutation.isSuccess, errorMessage, successMessage: mutation.data?.message ?? '' };
}
