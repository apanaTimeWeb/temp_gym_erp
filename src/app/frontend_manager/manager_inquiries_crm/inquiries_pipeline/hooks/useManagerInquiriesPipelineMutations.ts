// DATA FLOW: URL/local UI state or feature input → feature hook → module-owned TanStack Query/Zustand mutation/query → observable UI result.
'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ValidationErrorItem } from '@/lib/api';

import type { ManagerToastType } from '@/components/ui/manager_toast/ManagerToastTypes';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerInfrastructureShowErrorToast } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowErrorToast';

import { ManagerInquiriesPipelineApi } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/api/manager_inquiries_pipeline.api';
import { MANAGER_INQUIRIES_PIPELINE_QUERY_KEYS } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/api/manager_inquiries_pipeline.query_keys';
import type { ManagerInquiriesPipelineWritePayload } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/types/manager_inquiries_pipeline.types';

/** Carries backend field validationErrors alongside domain error messages for inline RHF mapping. */
export class ManagerInquiriesValidationError extends ManagerInfrastructureDomainError {
  readonly validationErrors?: ValidationErrorItem[];

  constructor(message: string, validationErrors?: ValidationErrorItem[]) {
    super(message);
    this.name = 'ManagerInquiriesValidationError';
    this.validationErrors = validationErrors;
  }
}

interface UseInquiriesMutationsProps {
  showToast: (msg: string, type: ManagerToastType) => void;
  onSuccessCallback?: () => void;
}

/**
 * @description Coordinates inquiry create/update/delete/convert mutations with authoritative backend error checking and cache reconciliation.
 * @dependencies Uses ManagerInquiriesPipelineApi, MANAGER_INQUIRIES_PIPELINE_QUERY_KEYS, ManagerInfrastructureDomainError, and error toast helper.
 * @edge-case Throws ManagerInquiriesValidationError on !response.success so failed requests invoke onError, map field errors inline, and keep user modal drafts open for retry.
 */
export function useManagerInquiriesPipelineMutations({ showToast, onSuccessCallback }: UseInquiriesMutationsProps) {
  const queryClient = useQueryClient();

  const invalidateQueries = () => {
    void queryClient.invalidateQueries({ queryKey: MANAGER_INQUIRIES_PIPELINE_QUERY_KEYS.all });
  };

  const createInquiryMutation = useMutation({
    mutationFn: async ({ data, idempotencyKey }: { data: ManagerInquiriesPipelineWritePayload; idempotencyKey: string }) => {
      const response = await ManagerInquiriesPipelineApi.createInquiry(data, idempotencyKey);
      if (!response.success) throw new ManagerInquiriesValidationError(response.message || 'Unable to create inquiry', response.validationErrors);
      return response;
    },
    onSuccess: (res) => {
      showToast(res.message, 'success');
      invalidateQueries();
      onSuccessCallback?.();
    },
    onError: (err) => {
      ManagerInfrastructureShowErrorToast(err, 'manager-inquiries-error');
    }
  });

  const updateInquiryMutation = useMutation({
    mutationFn: async ({ id, data, idempotencyKey }: { id: string; data: ManagerInquiriesPipelineWritePayload; idempotencyKey: string }) => {
      const response = await ManagerInquiriesPipelineApi.updateInquiry(id, data, idempotencyKey);
      if (!response.success) throw new ManagerInquiriesValidationError(response.message || 'Unable to update inquiry', response.validationErrors);
      return response;
    },
    onSuccess: (res) => {
      showToast(res.message, 'success');
      invalidateQueries();
      onSuccessCallback?.();
    },
    onError: (err) => {
      ManagerInfrastructureShowErrorToast(err, 'manager-inquiries-error');
    }
  });

  const deleteInquiryMutation = useMutation({
    mutationFn: async ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) => {
      const response = await ManagerInquiriesPipelineApi.deleteInquiry(id, idempotencyKey);
      if (!response.success) throw new ManagerInquiriesValidationError(response.message || 'Unable to delete inquiry', response.validationErrors);
      return response;
    },
    onSuccess: (res) => {
      showToast(res.message, 'success');
      invalidateQueries();
      onSuccessCallback?.();
    },
    onError: (err) => {
      ManagerInfrastructureShowErrorToast(err, 'manager-inquiries-error');
    }
  });

  const convertLeadMutation = useMutation({
    mutationFn: async ({ id, data, idempotencyKey }: { id: string; data: Record<string, unknown>; idempotencyKey: string }) => {
      const response = await ManagerInquiriesPipelineApi.convertLead(id, data, idempotencyKey);
      if (!response.success) throw new ManagerInquiriesValidationError(response.message || 'Unable to convert lead', response.validationErrors);
      return response;
    },
    onSuccess: (response) => {
      showToast(response.message, 'success');
      invalidateQueries();
      onSuccessCallback?.();
    },
    onError: (err) => {
      ManagerInfrastructureShowErrorToast(err, 'manager-inquiries-error');
    }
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
