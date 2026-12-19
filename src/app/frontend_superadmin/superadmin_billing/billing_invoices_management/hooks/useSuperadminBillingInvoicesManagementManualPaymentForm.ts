'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { useSuperadminBillingInvoicesManagementUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/hooks/useSuperadminBillingInvoicesManagementUnsavedChangesGuard';
import { SuperadminBillingInvoicesManualPaymentFormSchema } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/schemas/superadmin_billing_invoices_management_manual_payment_form.schemas';
import { applySuperadminBillingInvoicesManagementFormApiErrors } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/utils/SuperadminBillingInvoicesManagementFormApiErrors';

import type { SuperadminBillingInvoicesManualPaymentFormValues } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/schemas/superadmin_billing_invoices_management_manual_payment_form.schemas';

type SuperadminBillingInvoicesManualPaymentFormInput = z.input<typeof SuperadminBillingInvoicesManualPaymentFormSchema>;

// DATA FLOW: Manual payment fields → React Hook Form/Zod → owning page mutation → query invalidation → updated invoice table.
// RESPONSIBILITY: Owns manual-payment form setup and submit contract; it does not call the API directly.
/**
 * @description Owns manual-payment form state, Zod validation, and submission-state handling for the invoice modal.
 * @dependencies React Hook Form, Zod resolver, and the parent feature mutation callback.
 * @edge-case Failed mutations do not reset the entered amount; the form resets only after the parent confirms the payment was recorded.
 */
export function useSuperadminBillingInvoicesManagementManualPaymentForm(
  onSave: (amount: number, details?: { paymentMethod?: string; referenceNumber?: string; paymentDate?: string; notes?: string }) => Promise<boolean>,
  unsavedChangesMessage = 'Unsaved manual payment changes'
) {
  const t = useTranslations('superadmin_billing_invoices');
  const form = useForm<SuperadminBillingInvoicesManualPaymentFormInput, unknown, SuperadminBillingInvoicesManualPaymentFormValues>({
    resolver: zodResolver(SuperadminBillingInvoicesManualPaymentFormSchema),
    defaultValues: {
      amount: undefined,
      paymentMethod: 'BANK_TRANSFER',
      referenceNumber: '',
      paymentDate: new Date().toISOString().split('T')[0],
      notes: '',
    },
  });

  useSuperadminBillingInvoicesManagementUnsavedChangesGuard(form.formState.isDirty && !form.formState.isSubmitting, unsavedChangesMessage);

  const handleSubmit = form.handleSubmit(async (values) => {
    try {
      const recorded = await onSave(values.amount, {
        paymentMethod: values.paymentMethod,
        referenceNumber: values.referenceNumber,
        paymentDate: values.paymentDate,
        notes: values.notes,
      });
      if (recorded) form.reset();
    } catch (error: unknown) {
      applySuperadminBillingInvoicesManagementFormApiErrors(error, form.setError, ['amount', 'paymentMethod', 'referenceNumber', 'paymentDate', 'notes'], t('ui.manual_payment_failed_retry'));
    }
  });

  return {
    register: form.register,
    handleSubmit,
    errors: form.formState.errors,
    isSubmitting: form.formState.isSubmitting,
    isDirty: form.formState.isDirty,
  };
}

