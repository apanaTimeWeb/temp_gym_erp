// DATA FLOW: Finance payment form → RHF/Zod → useManagerFinancePaymentsAndSummaryMutations → ManagerFinancePaymentsAndSummaryApi → authoritative response → query invalidation/UI close.
'use client';

import { useEffect, useRef, type BaseSyntheticEvent } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm, type FieldPath } from 'react-hook-form';

import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureUnsavedChangesGuard';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureGetErrorMessage';
import { ManagerInfrastructureIdempotency } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureIdempotency';
import { ManagerInfrastructureShowErrorToast } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowErrorToast';
import { ManagerInfrastructureShowSuccessToast } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowSuccessToast';

import { useManagerFinancePaymentsAndSummaryMutations } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/hooks/useManagerFinancePaymentsAndSummaryMutations';
import { managerFinancePaymentFormSchema } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/schemas/manager_finance_payments_and_summary_payment_form.schemas';
import { useManagerFinancePaymentsAndSummaryUiStore } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/state/useManagerFinancePaymentsAndSummaryUiStore';
import type { ManagerFinancePaymentsAndSummaryPaymentFormInput, ManagerFinancePaymentsAndSummaryPaymentFormOutput } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/types/manager_finance_payments_and_summary_payment_form.types';

/**
 * @description Coordinates the Finance payment form from RHF/Zod through the dedicated mutation hook.
 * @dependencies Finance form schema, mutation hook, UI store, idempotency and toast infrastructure.
 * @edge-case Reset and close happen only after authoritative mutation success; failed submissions preserve user input.
 */
export function useManagerFinancePaymentsAndSummaryPaymentForm() {
  const t = useTranslations('MANAGER_FINANCE_PAYMENTS_AND_SUMMARY');
  const ui = useManagerFinancePaymentsAndSummaryUiStore();
  const { createPayment } = useManagerFinancePaymentsAndSummaryMutations();
  const idempotencyKeyRef = useRef<string | null>(null);
  const form = useForm<ManagerFinancePaymentsAndSummaryPaymentFormInput, unknown, ManagerFinancePaymentsAndSummaryPaymentFormOutput>({
    resolver: zodResolver(managerFinancePaymentFormSchema),
    defaultValues: {
      memberId: ui.paymentPrefill?.memberId ?? '',
      amount: ui.paymentPrefill?.amount ?? 0,
      method: 'UPI',
      notes: ui.paymentPrefill?.notes ?? '',
      paidAt: new Date().toISOString().slice(0, 10),
      paymentType: ui.paymentPrefill?.paymentType ?? 'FULL',
    },
    mode: 'onSubmit'
  });
  const { reset, handleSubmit, formState: { isDirty } } = form;

  useEffect(() => {
    if (!ui.paymentPrefill) return;
    reset({
      memberId: ui.paymentPrefill.memberId ?? '',
      amount: ui.paymentPrefill.amount ?? 0,
      method: 'UPI',
      notes: ui.paymentPrefill.notes ?? '',
      paidAt: new Date().toISOString().slice(0, 10),
      paymentType: ui.paymentPrefill.paymentType ?? 'FULL',
    });
  }, [ui.paymentPrefill, reset]);

  const { confirmAndClose } = useManagerInfrastructureUnsavedChangesGuard(
    isDirty && !createPayment.isPending,
  );
  const close = () => {
    if (!createPayment.isPending) {
      void confirmAndClose(() => ui.setShowModal(false));
    }
  };
  const submit = async (event?: BaseSyntheticEvent) =>
    handleSubmit(async (values) => {
      const key = idempotencyKeyRef.current ?? ManagerInfrastructureIdempotency();
      idempotencyKeyRef.current = key;
      try {
        form.clearErrors('root');
        const response = await createPayment.mutateAsync({ payload: values, idempotencyKey: key });
        ManagerInfrastructureShowSuccessToast(response.message, 'manager-finance-payment-success');
        idempotencyKeyRef.current = null;
        reset({ memberId: '', amount: 0, method: 'UPI', notes: '', paidAt: new Date().toISOString().slice(0, 10), paymentType: 'FULL' });
        ui.setShowModal(false);
      } catch (error: unknown) {
        const maybeValidationErrors =
          error instanceof ManagerInfrastructureDomainError &&
          'validationErrors' in error &&
          Array.isArray(error.validationErrors)
            ? (error.validationErrors as Array<{ field: string; message: string }>)
            : undefined;
        if (maybeValidationErrors?.length) {
          for (const item of maybeValidationErrors) {
            form.setError(item.field as FieldPath<ManagerFinancePaymentsAndSummaryPaymentFormInput>, { type: 'server', message: item.message });
          }
        }
        form.setError('root', {
          type: 'server',
          message: ManagerInfrastructureGetErrorMessage(error, t('TEXT_GENERIC_ERROR')),
        });
        ManagerInfrastructureShowErrorToast(error, 'manager-finance-payment-error');
      }
    })(event);
  return { form, createPayment, close, submit };
}
