// RESPONSIBILITY: Owns Booking form state, validation, mutation lifecycle, idempotent retry, and dirty-state protection.
// DATA FLOW: Form → RHF/Zod → API client → canonical backend response → user-visible success/error.
'use client';

import { useCallback, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useMutation } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createPublicLandingBooking } from '@/app/frontend_public/public_landing/landing_booking/api/PublicLandingBookingApi';
import { PublicLandingBookingSchema } from '@/app/frontend_public/public_landing/landing_booking/schemas/PublicLandingBookingSchema';
import { EMPTY_LANDING_BOOKING_FORM } from '@/app/frontend_public/public_landing/landing_booking/constants/PublicLandingBookingFormConstants';
import { LANDING_API_ERROR_CODES } from '@/app/frontend_public/public_landing/landing_booking/constants/PublicLandingBookingApiErrorConstants';
import { PublicLandingApiRequestError } from '@/app/frontend_public/public_landing/landing_booking/types/PublicLandingBookingTypes';
import { usePublicLandingUnsavedChangesGuard } from '@/app/frontend_public/public_landing/landing_booking/hooks/usePublicLandingBookingUnsavedChangesGuard';
import type { PublicLandingBookingFormValues } from '@/app/frontend_public/public_landing/landing_booking/types/PublicLandingBookingTypes';

/** Orchestrates the booking workflow without rendering JSX.
 * @dependencies RHF, Zod, TanStack Query mutation state, PublicLanding booking API, translations, and dirty-form guard.
 * @edge-case One idempotency key is generated per valid submit intent and reused for retry; it is reset only after success or explicit start-new.
 */
export function usePublicLandingBookingForm() {
  const t = useTranslations('LANDING');
  const [lastIntent, setLastIntent] = useState<{ values: PublicLandingBookingFormValues; idempotencyKey: string } | null>(null);
  const form = useForm<PublicLandingBookingFormValues>({ defaultValues: EMPTY_LANDING_BOOKING_FORM, resolver: zodResolver(PublicLandingBookingSchema), mode: 'onBlur', reValidateMode: 'onChange' });
  const currentValues = useWatch({ control: form.control });
  const mutation = useMutation({
    mutationFn: ({ values, idempotencyKey }: { values: PublicLandingBookingFormValues; idempotencyKey: string }) => createPublicLandingBooking(values, idempotencyKey),
    onSuccess: () => { setLastIntent(null); },
    onError: (mutationError: unknown) => {
      // Only trusted field identifiers map to RHF; do not translate arbitrary backend messages.
      if (!(mutationError instanceof PublicLandingApiRequestError) || !mutationError.validationErrors?.length) return;
      for (const issue of mutationError.validationErrors) {
        if (['name', 'email', 'phone', 'date', 'type'].includes(issue.field)) {
          form.setError(issue.field as keyof PublicLandingBookingFormValues, { type: 'server', message: issue.message });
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
      const orderedFields: (keyof PublicLandingBookingFormValues)[] = ['type', 'name', 'email', 'phone', 'date'];
      const firstInvalid = orderedFields.find((field) => Boolean(fieldErrors[field]));
      if (!firstInvalid) return;
      form.setFocus(firstInvalid);
      const targetId = firstInvalid === 'type' ? undefined : `landing-booking-${firstInvalid}`;
      if (targetId && typeof document !== 'undefined') {
        const element = document.getElementById(targetId);
        element?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
      }
    },
  );

  const retry = useCallback(() => {
    if (mutation.isPending || !lastIntent) return;
    mutation.mutate(lastIntent);
  }, [lastIntent, mutation]);

  const startNewBooking = useCallback(() => {
    mutation.reset(); setLastIntent(null); form.reset(EMPTY_LANDING_BOOKING_FORM);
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
        ? t('errors.bookingRequestFailed')
        : '';

  return { form, errors, navigationGuard, submit, retry, canRetry, startNewBooking, isSubmitting: mutation.isPending, isSuccess: mutation.isSuccess, errorMessage, successMessage: mutation.data?.message ?? '' };
}
