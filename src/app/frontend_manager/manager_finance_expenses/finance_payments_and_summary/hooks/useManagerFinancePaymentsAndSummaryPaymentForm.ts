// DATA FLOW: Finance payment form → RHF/Zod → fingerprint UUIDv4 Idempotency-Key → mutation hook → authoritative response → scoped invalidation/UI close.
'use client';

import { useEffect, useRef, useState, type BaseSyntheticEvent } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm, type FieldErrors, type FieldPath } from 'react-hook-form';

import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureUnsavedChangesGuard';

import { useManagerFinancePaymentsAndSummaryMutations } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/hooks/useManagerFinancePaymentsAndSummaryMutations';
import { managerFinancePaymentFormSchema } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/schemas/manager_finance_payments_and_summary_payment_form.schemas';
import { useManagerFinancePaymentsAndSummaryUiStore } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/state/useManagerFinancePaymentsAndSummaryUiStore';
import type { ManagerFinancePaymentsAndSummaryPaymentFormInput, ManagerFinancePaymentsAndSummaryPaymentFormOutput } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/types/manager_finance_payments_and_summary_payment_form.types';
import { getManagerFinancePaymentsAndSummaryErrorMessage, ManagerFinancePaymentsAndSummaryDomainError } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/utils/ManagerFinancePaymentsAndSummaryDomainError';
import { showManagerFinancePaymentsAndSummaryErrorToast, showManagerFinancePaymentsAndSummarySuccessToast } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/utils/ManagerFinancePaymentsAndSummaryErrorToast';
import { getManagerFinancePaymentsAndSummaryIntentIdempotencyKey, type ManagerFinanceIntentIdempotencyState } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/utils/ManagerFinancePaymentsAndSummaryIdempotency';

const FIELD_FOCUS_ORDER: readonly FieldPath<ManagerFinancePaymentsAndSummaryPaymentFormInput>[] = [
  'memberId',
  'paymentType',
  'remainingDue',
  'nextDueDate',
  'amount',
  'method',
  'paidAt',
  'notes',
];

const FIELD_DOM_IDS: Partial<Record<FieldPath<ManagerFinancePaymentsAndSummaryPaymentFormInput>, string>> = {
  memberId: 'manager-finance-payment-member',
  paymentType: 'manager-finance-payment-type',
  remainingDue: 'manager-finance-payment-remaining-due',
  nextDueDate: 'manager-finance-payment-next-due-date',
  amount: 'manager-finance-payment-amount',
  method: 'manager-finance-payment-method',
  paidAt: 'manager-finance-payment-paid-at',
  notes: 'manager-finance-payment-notes',
};

function buildDefaultValues(prefill?: { memberId?: string; amount?: number; paymentType?: 'FULL' | 'PARTIAL' | 'DUE_SETTLEMENT'; notes?: string } | null): ManagerFinancePaymentsAndSummaryPaymentFormInput {
  return {
    memberId: prefill?.memberId ?? '',
    amount: prefill?.amount ?? 0,
    method: 'UPI',
    notes: prefill?.notes ?? '',
    paidAt: new Date().toISOString().slice(0, 10),
    paymentType: prefill?.paymentType ?? 'FULL',
    remainingDue: 0,
    nextDueDate: '',
  };
}

/**
 * @description Coordinates the Finance payment form from RHF/Zod through the dedicated mutation hook.
 * @dependencies Finance form schema, mutation hook, UI store, fingerprint idempotency, and sonner toast helpers.
 * @edge-case Reuses the same UUIDv4 key on exact retries, rotates when payload changes, scrolls/focuses topmost invalid field, and closes only after server success.
 */
export function useManagerFinancePaymentsAndSummaryPaymentForm() {
  const t = useTranslations('MANAGER_FINANCE_PAYMENTS_AND_SUMMARY');
  const ui = useManagerFinancePaymentsAndSummaryUiStore();
  const { createPayment } = useManagerFinancePaymentsAndSummaryMutations();
  const idempotencyStateRef = useRef<ManagerFinanceIntentIdempotencyState | null>(null);
  const [invalidFocusRequest, setInvalidFocusRequest] = useState<{ field: FieldPath<ManagerFinancePaymentsAndSummaryPaymentFormInput>; token: number } | null>(null);

  const form = useForm<ManagerFinancePaymentsAndSummaryPaymentFormInput, unknown, ManagerFinancePaymentsAndSummaryPaymentFormOutput>({
    resolver: zodResolver(managerFinancePaymentFormSchema),
    defaultValues: buildDefaultValues(ui.paymentPrefill),
    mode: 'onSubmit',
  });
  const { reset, handleSubmit, formState: { isDirty } } = form;

  // EFFECT: Syncs prefill values into the form when opening Collect Due from table/defaulters and clears stale retry keys.
  useEffect(() => {
    if (!ui.paymentPrefill) return;
    idempotencyStateRef.current = null;
    reset(buildDefaultValues(ui.paymentPrefill));
  }, [ui.paymentPrefill, reset]);

  // EFFECT: Commit-safe scroll and focus on the topmost invalid field after RHF updates aria-invalid state.
  useEffect(() => {
    if (!invalidFocusRequest) return;
    const frameId = window.requestAnimationFrame(() => {
      const domId = FIELD_DOM_IDS[invalidFocusRequest.field];
      const target = domId ? document.getElementById(domId) : null;
      if (target instanceof HTMLElement) {
        if (typeof target.scrollIntoView === 'function') {
          target.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
        target.focus();
      }
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [invalidFocusRequest]);

  const { confirmAndClose } = useManagerInfrastructureUnsavedChangesGuard(isDirty && !createPayment.isPending);

  const close = () => {
    if (!createPayment.isPending) {
      void confirmAndClose(() => ui.setShowModal(false));
    }
  };

  const handleInvalidSubmit = (fieldErrors: FieldErrors<ManagerFinancePaymentsAndSummaryPaymentFormInput>) => {
    const firstInvalid = FIELD_FOCUS_ORDER.find((name) => Boolean(fieldErrors[name]));
    if (firstInvalid) {
      setInvalidFocusRequest((prev) => ({ field: firstInvalid, token: (prev?.token ?? 0) + 1 }));
    }
  };

  const submit = async (event?: BaseSyntheticEvent) =>
    handleSubmit(async (values) => {
      const key = getManagerFinancePaymentsAndSummaryIntentIdempotencyKey(idempotencyStateRef, JSON.stringify(values));
      try {
        form.clearErrors('root');
        const response = await createPayment.mutateAsync({ payload: values, idempotencyKey: key });
        showManagerFinancePaymentsAndSummarySuccessToast(response.message, 'manager-finance-payment-success');
        idempotencyStateRef.current = null;
        reset(buildDefaultValues(null));
        ui.setShowModal(false);
      } catch (error: unknown) {
        if (error instanceof ManagerFinancePaymentsAndSummaryDomainError && error.validationErrors?.length) {
          for (const item of error.validationErrors) {
            form.setError(item.field as FieldPath<ManagerFinancePaymentsAndSummaryPaymentFormInput>, { type: 'server', message: item.message });
          }
          const firstServerField = FIELD_FOCUS_ORDER.find((name) => error.validationErrors?.some((v) => v.field === name));
          if (firstServerField) {
            setInvalidFocusRequest((prev) => ({ field: firstServerField, token: (prev?.token ?? 0) + 1 }));
          }
        }
        form.setError('root', {
          type: 'server',
          message: getManagerFinancePaymentsAndSummaryErrorMessage(error, t('TEXT_GENERIC_ERROR')),
        });
        showManagerFinancePaymentsAndSummaryErrorToast(error, 'manager-finance-payment-error', t('TEXT_GENERIC_ERROR'));
      }
    }, handleInvalidSubmit)(event);

  return { form, createPayment, close, submit };
}
