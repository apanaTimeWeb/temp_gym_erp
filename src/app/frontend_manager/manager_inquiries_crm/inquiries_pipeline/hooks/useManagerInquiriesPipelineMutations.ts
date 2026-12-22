// DATA FLOW: URL/local UI state or feature input → feature hook → module-owned TanStack Query mutation → scoped cache invalidation.
'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import type { ManagerToastType } from '@/components/ui/manager_toast/ManagerToastTypes';

import { ManagerInquiriesPipelineApi } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/api/manager_inquiries_pipeline.api';
import { MANAGER_INQUIRIES_PIPELINE_QUERY_KEYS } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/api/manager_inquiries_pipeline.query_keys';
import type { ManagerInquiriesPipelineWritePayload } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/types/manager_inquiries_pipeline.types';
import { ManagerInquiriesPipelineDomainError } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/utils/ManagerInquiriesPipelineDomainError';
import { showManagerInquiriesPipelineErrorToast } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/utils/ManagerInquiriesPipelineErrorToast';

/** Preserved alias carrying backend field validationErrors alongside domain error messages. */
export const ManagerInquiriesValidationError = ManagerInquiriesPipelineDomainError;

interface UseInquiriesMutationsProps {
  showToast: (msg: string, type: ManagerToastType) => void;
  onSuccessCallback?: () => void;
}

/**
 * @description Coordinates inquiry create/update/delete/convert mutations with authoritative error checking and scoped cache reconciliation.
 * @dependencies Uses ManagerInquiriesPipelineApi, MANAGER_INQUIRIES_PIPELINE_QUERY_KEYS, usePermissions(), and local error/toast helpers.
 * @edge-case Throws ManagerInquiriesPipelineDomainError on !response.success so failed requests map field errors inline and preserve drafts.
 */
export function useManagerInquiriesPipelineMutations({ showToast, onSuccessCallback }: UseInquiriesMutationsProps) {
  const t = useTranslations('MANAGER_INQUIRIES_PIPELINE');
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const scope = {
    tenantId: user?.tenantId ?? null,
    branchId: null,
    userId: user?.id ?? null,
  };

  const invalidateQueries = () => {
    void queryClient.invalidateQueries({ queryKey: MANAGER_INQUIRIES_PIPELINE_QUERY_KEYS.scopedAll(scope) });
  };

  const createInquiryMutation = useMutation({
    mutationFn: async ({ data, idempotencyKey }: { data: ManagerInquiriesPipelineWritePayload; idempotencyKey: string }) => {
      const response = await ManagerInquiriesPipelineApi.createInquiry(data, idempotencyKey);
      if (!response.success) {
        throw new ManagerInquiriesPipelineDomainError(response.message || t('TEXT_GENERIC_ERROR'), response.validationErrors, response.statusCode);
      }
      return response;
    },
    onSuccess: (res) => {
      showToast(res.message, 'success');
      invalidateQueries();
      onSuccessCallback?.();
    },
    onError: (err) => {
      showManagerInquiriesPipelineErrorToast(err, 'manager-inquiries-error', t('TEXT_GENERIC_ERROR'));
    },
  });

  const updateInquiryMutation = useMutation({
    mutationFn: async ({ id, data, idempotencyKey }: { id: string; data: ManagerInquiriesPipelineWritePayload; idempotencyKey: string }) => {
      const response = await ManagerInquiriesPipelineApi.updateInquiry(id, data, idempotencyKey);
      if (!response.success) {
        throw new ManagerInquiriesPipelineDomainError(response.message || t('TEXT_GENERIC_ERROR'), response.validationErrors, response.statusCode);
      }
      return response;
    },
    onSuccess: (res) => {
      showToast(res.message, 'success');
      invalidateQueries();
      onSuccessCallback?.();
    },
    onError: (err) => {
      showManagerInquiriesPipelineErrorToast(err, 'manager-inquiries-error', t('TEXT_GENERIC_ERROR'));
    },
  });

  const deleteInquiryMutation = useMutation({
    mutationFn: async ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) => {
      const response = await ManagerInquiriesPipelineApi.deleteInquiry(id, idempotencyKey);
      if (!response.success) {
        throw new ManagerInquiriesPipelineDomainError(response.message || t('TEXT_GENERIC_ERROR'), response.validationErrors, response.statusCode);
      }
      return response;
    },
    onSuccess: (res) => {
      showToast(res.message, 'success');
      invalidateQueries();
      onSuccessCallback?.();
    },
    onError: (err) => {
      showManagerInquiriesPipelineErrorToast(err, 'manager-inquiries-error', t('TEXT_GENERIC_ERROR'));
    },
  });

  const convertLeadMutation = useMutation({
    mutationFn: async ({ id, data, idempotencyKey }: { id: string; data: Record<string, unknown>; idempotencyKey: string }) => {
      const response = await ManagerInquiriesPipelineApi.convertLead(id, data, idempotencyKey);
      if (!response.success) {
        throw new ManagerInquiriesPipelineDomainError(response.message || t('TEXT_GENERIC_ERROR'), response.validationErrors, response.statusCode);
      }
      return response;
    },
    onSuccess: (response) => {
      showToast(response.message, 'success');
      invalidateQueries();
      onSuccessCallback?.();
    },
    onError: (err) => {
      showManagerInquiriesPipelineErrorToast(err, 'manager-inquiries-error', t('TEXT_GENERIC_ERROR'));
    },
  });

  return {
    createInquiry: createInquiryMutation.mutateAsync,
    isCreating: createInquiryMutation.isPending,
    updateInquiry: updateInquiryMutation.mutateAsync,
    isUpdating: updateInquiryMutation.isPending,
    deleteInquiry: deleteInquiryMutation.mutateAsync,
    isDeleting: deleteInquiryMutation.isPending,
    convertLead: convertLeadMutation.mutateAsync,
    isConverting: convertLeadMutation.isPending,
  };
}
