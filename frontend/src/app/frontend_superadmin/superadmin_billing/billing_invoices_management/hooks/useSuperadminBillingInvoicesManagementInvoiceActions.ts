'use client';

// DATA FLOW: Inputs enter useSuperadminBillingInvoicesManagementInvoiceActions, flow through its feature-owned state/API dependencies, and return typed UI state/actions to the owning Superadmin feature.
// RESPONSIBILITY: Owns invoice export/download/email actions for Superadmin invoice surfaces.


import { useMemo, useRef } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from '@/lib/toast';

import { usePermissions } from '@/lib/usePermissions';

import { invoicesApi } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/api/superadmin_billing_invoices_management.api';
import { SUPERADMIN_BILLING_INVOICES_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/api/superadmin_billing_invoices_management.query_keys';
import {
  createSuperadminBillingInvoicesIdempotencyKey,
  createSuperadminBillingInvoicesManagementFormApiError,
  sanitizeSuperadminBillingInvoicesMessage,
} from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/utils/SuperadminBillingInvoicesManagementFormApiErrors';

export class SuperadminBillingInvoicesDomainActionError extends Error {
  statusCode?: number;
  constructor(message: string, statusCode?: number) {
    super(message);
    this.name = 'SuperadminBillingInvoicesDomainActionError';
    this.statusCode = statusCode;
  }
}

export function useSuperadminBillingInvoicesManagementInvoiceActions() {
  const queryClient = useQueryClient();
  const t = useTranslations('superadmin_billing_invoices');
  const { user } = usePermissions();
  const scopedRootKey = useMemo(
    () => SUPERADMIN_BILLING_INVOICES_QUERY_KEYS.scoped({ tenantId: user?.tenantId, userId: user?.id }),
    [user?.tenantId, user?.id],
  );
  const resendKeysRef = useRef(new Map<string, string>());
  const exportMutation = useMutation({
    mutationFn: (params?: Record<string, string>) => invoicesApi.exportInvoiceReport(params),
  });
  const downloadMutation = useMutation({
    mutationFn: (id: string) => invoicesApi.fetchInvoiceDownloadUrl(id),
  });
  const resendMutation = useMutation({
    mutationFn: async ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) => {
      const response = await invoicesApi.resendInvoiceEmail(id, idempotencyKey);
      if (!response.success) {
        const safeMessage = sanitizeSuperadminBillingInvoicesMessage(response.message, response.statusCode, t('ui.invoice_email_error_retry_4e5d7b3a'));
        throw new SuperadminBillingInvoicesDomainActionError(safeMessage, response.statusCode);
      }
      return response;
    },
    onSuccess: async (response, variables) => {
      resendKeysRef.current.delete(variables.id);
      await queryClient.invalidateQueries({ queryKey: scopedRootKey });
      toast.success(response.message?.trim() || t('ui.invoice_resent_success'), { id: `resend-${variables.id}` });
    },
  });
  const safeActionErrorMessage = (error: unknown, fallback: string): string => {
    if (error instanceof SuperadminBillingInvoicesDomainActionError) {
      return sanitizeSuperadminBillingInvoicesMessage(error.message, error.statusCode, fallback);
    }
    if (error instanceof Error && error.name === 'SuperadminBillingInvoicesManagementFormApiError') {
      return sanitizeSuperadminBillingInvoicesMessage(error.message, (error as { statusCode?: number }).statusCode, fallback);
    }
    return fallback;
  };
  const openSafeUrl = (rawUrl: string) => {
    if (typeof window === 'undefined') return;
    const downloadUrl = new URL(rawUrl, window.location.origin);
    if (downloadUrl.protocol !== 'https:' && downloadUrl.protocol !== 'http:') throw new Error('invalid download URL');
    window.open(downloadUrl.toString(), '_blank', 'noopener,noreferrer');
  };
  const exportInvoices = async (params?: Record<string, string>) => {
    if (exportMutation.isPending) return null;
    try {
      const response = await exportMutation.mutateAsync(params);
      if (!response.success || !response.data?.downloadUrl) throw createSuperadminBillingInvoicesManagementFormApiError(response, t('ui.invoice_export_error_retry_7c4e1b8d'));
      openSafeUrl(response.data.downloadUrl);
      toast.success(response.message?.trim() || t('ui.invoice_export_ready_success'), { id: 'invoice-export' });
      return response;
    } catch (error: unknown) {
      toast.error(safeActionErrorMessage(error, t('ui.invoice_export_error_retry_7c4e1b8d')), { id: 'invoice-export' });
      return null;
    }
  };
  const downloadInvoice = async (id: string) => {
    if (downloadMutation.isPending) return null;
    try {
      const response = await downloadMutation.mutateAsync(id);
      if (!response.success || !response.data?.downloadUrl) throw createSuperadminBillingInvoicesManagementFormApiError(response, t('ui.invoice_download_error_retry_1c4a8e2d'));
      openSafeUrl(response.data.downloadUrl);
      toast.success(response.message?.trim() || t('ui.invoice_download_ready_success'), { id: `dl-${id}` });
      return response;
    } catch (error: unknown) {
      toast.error(safeActionErrorMessage(error, t('ui.invoice_download_error_retry_1c4a8e2d')), { id: `dl-${id}` });
      return null;
    }
  };
  const resendInvoice = async (id: string) => {
    if (resendMutation.isPending) return null;
    try {
      const existingKey = resendKeysRef.current.get(id);
      const idempotencyKey = existingKey ?? createSuperadminBillingInvoicesIdempotencyKey();
      if (!existingKey) resendKeysRef.current.set(id, idempotencyKey);
      return await resendMutation.mutateAsync({ id, idempotencyKey });
    } catch (error: unknown) {
      toast.error(safeActionErrorMessage(error, t('ui.invoice_email_error_retry_4e5d7b3a')), { id: `resend-${id}` });
      return null;
    }
  };
  return {
    exportInvoices,
    downloadInvoice,
    resendInvoice,
    isExporting: exportMutation.isPending,
    isDownloading: downloadMutation.isPending,
    isResending: resendMutation.isPending,
  };
}
