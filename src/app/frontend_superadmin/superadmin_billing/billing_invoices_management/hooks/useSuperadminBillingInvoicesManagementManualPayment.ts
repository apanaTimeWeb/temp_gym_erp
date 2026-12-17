'use client';

// DATA FLOW: Owning feature API/query/store state → useSuperadminBillingInvoicesManagementManualPayment → consuming feature component.


import { useRef } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { useConfirm } from '@/components/ui/Feedback/ConfirmProvider';

import { invoicesApi } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/api/superadmin_billing_invoices_management.api';
import { SUPERADMIN_BILLING_INVOICES_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/api/superadmin_billing_invoices_management.query_keys';
import { SUPERADMIN_INVOICE_DEFAULT_CURRENCY } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/constants/superadmin_billing_invoices_management.constants';
import { createSuperadminBillingInvoicesIdempotencyKey, createSuperadminBillingInvoicesManagementFormApiError } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/utils/SuperadminBillingInvoicesManagementFormApiErrors';

/**
 * @description Owns the manual invoice-payment confirmation and mutation lifecycle for Superadmin Invoices.
 * @dependencies Uses the owning feature API, query-key registry, and approved confirmation/toast infrastructure.
 * @edge-case Reuses one idempotency key for retries of the same confirmed payment intent and clears it only after success.
 */
export function useSuperadminBillingInvoicesManagementManualPayment() {
  const queryClient = useQueryClient();
  const t = useTranslations('superadmin_billing_invoices');
  const { confirm } = useConfirm();
  const idempotencyKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const mutation = useMutation({
    mutationFn: (data: { gymId: string; amount: number; planName: string; idempotencyKey: string; paymentMethod?: string; referenceNumber?: string; paymentDate?: string; notes?: string }) =>
      invoicesApi.createManualPayment({
        gymId: data.gymId,
        amount: data.amount,
        planName: data.planName,
        currency: SUPERADMIN_INVOICE_DEFAULT_CURRENCY,
        paymentMethod: data.paymentMethod,
        referenceNumber: data.referenceNumber,
        paymentDate: data.paymentDate,
        notes: data.notes,
      }, data.idempotencyKey),
    onSuccess: async (response) => {
      if (!response.success || !response.data) throw createSuperadminBillingInvoicesManagementFormApiError(response);
      await queryClient.invalidateQueries({ queryKey: SUPERADMIN_BILLING_INVOICES_QUERY_KEYS.all });
      idempotencyKeyRef.current = null;
      toast.success(response.message, { id: 'superadmin-invoices-manual-payment-success' });
    },
    onError: (error: unknown) => {
      const message = error instanceof Error && error.name === 'SuperadminBillingInvoicesManagementFormApiError' && error.message.trim()
        ? error.message
        : t('ui.manual_payment_failed_retry');
      toast.error(message, { id: 'superadmin-invoices-manual-payment-error' });
    },
  });

  const handleLogManualPayment = async (
    gymId: string,
    amount: number,
    planName: string,
    details?: { paymentMethod?: string; referenceNumber?: string; paymentDate?: string; notes?: string }
  ) => {
    const confirmed = await confirm({
      title: t('ui.record_manual_payment_title_repair'),
      message: t('ui.record_manual_payment_message_repair', { amount, planName }),
      type: 'warning',
      confirmText: t('ui.record_payment_action_repair'),
      cancelText: t('ui.cancel_action_repair'),
    });
    if (!confirmed) return false;
    const fingerprint = JSON.stringify({ gymId, amount, planName, currency: SUPERADMIN_INVOICE_DEFAULT_CURRENCY, ...details });
    if (!idempotencyKeyRef.current || idempotencyKeyRef.current.fingerprint !== fingerprint) idempotencyKeyRef.current = { fingerprint, key: createSuperadminBillingInvoicesIdempotencyKey() };
    await mutation.mutateAsync({ gymId, amount, planName, idempotencyKey: idempotencyKeyRef.current.key, ...details });
    return true;
  };

  return { handleLogManualPayment, isLoggingPayment: mutation.isPending };
}
