'use client';

// DATA FLOW: Owning feature API/query/store state → useSuperadminBillingInvoicesManagementManualPayment → consuming feature component.


import { useMemo, useRef } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from '@/lib/toast';

import { useConfirm } from '@/components/ui/Feedback/ConfirmProvider';
import { usePermissions } from '@/lib/usePermissions';

import { invoicesApi } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/api/superadmin_billing_invoices_management.api';
import { SUPERADMIN_BILLING_INVOICES_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/api/superadmin_billing_invoices_management.query_keys';
import { SUPERADMIN_INVOICE_DEFAULT_CURRENCY } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/constants/superadmin_billing_invoices_management.constants';
import {
  createSuperadminBillingInvoicesIdempotencyKey,
  createSuperadminBillingInvoicesManagementFormApiError,
  sanitizeSuperadminBillingInvoicesMessage,
} from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/utils/SuperadminBillingInvoicesManagementFormApiErrors';

/**
 * @description Owns the manual invoice-payment confirmation and mutation lifecycle for Superadmin Invoices.
 * @dependencies Uses the owning feature API, query-key registry, and approved confirmation/toast infrastructure.
 * @edge-case Reuses one idempotency key for retries of the same confirmed payment intent and clears it only after success.
 */
export function useSuperadminBillingInvoicesManagementManualPayment() {
  const queryClient = useQueryClient();
  const t = useTranslations('superadmin_billing_invoices');
  const { user } = usePermissions();
  const scopedRootKey = useMemo(
    () => SUPERADMIN_BILLING_INVOICES_QUERY_KEYS.scoped({ tenantId: user?.tenantId, userId: user?.id }),
    [user?.tenantId, user?.id],
  );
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
      if (!response.success || !response.data) throw createSuperadminBillingInvoicesManagementFormApiError(response, t('ui.manual_payment_failed_retry'));
      await queryClient.invalidateQueries({ queryKey: scopedRootKey });
      idempotencyKeyRef.current = null;
      toast.success(response.message?.trim() || t('ui.manual_payment_recorded_success'), { id: 'superadmin-invoices-manual-payment-success' });
    },
    onError: (error: unknown) => {
      const message = error instanceof Error && error.name === 'SuperadminBillingInvoicesManagementFormApiError'
        ? sanitizeSuperadminBillingInvoicesMessage(error.message, (error as { statusCode?: number }).statusCode, t('ui.manual_payment_failed_retry'))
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
    if (mutation.isPending) return false;
    let confirmed = false;
    try {
      confirmed = await confirm({
        title: t('ui.record_manual_payment_title_repair'),
        message: t('ui.record_manual_payment_message_repair', { amount, planName }),
        type: 'warning',
        confirmText: t('ui.record_payment_action_repair'),
        cancelText: t('ui.cancel_action_repair'),
      });
    } catch {
      return false;
    }
    if (!confirmed) return false;
    const fingerprint = JSON.stringify({ gymId, amount, planName, currency: SUPERADMIN_INVOICE_DEFAULT_CURRENCY, ...details });
    if (!idempotencyKeyRef.current || idempotencyKeyRef.current.fingerprint !== fingerprint) idempotencyKeyRef.current = { fingerprint, key: createSuperadminBillingInvoicesIdempotencyKey() };
    await mutation.mutateAsync({ gymId, amount, planName, idempotencyKey: idempotencyKeyRef.current.key, ...details });
    return true;
  };

  return { handleLogManualPayment, isLoggingPayment: mutation.isPending };
}
