// DATA FLOW: User intent → this module mutation hook → live backend API → query invalidation → consuming module UI.
'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ValidationErrorItem } from '@/lib/api';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerInfrastructureShowErrorToast } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowErrorToast';
import { ManagerInfrastructureShowSuccessToast } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowSuccessToast';
import { ManagerSupportTicketsApi } from '@/app/frontend_manager/manager_help_support/support_tickets/api/manager_support_tickets.api';
import { ManagerSupportTicketsQueryKeys } from '@/app/frontend_manager/manager_help_support/support_tickets/api/manager_support_tickets.query_keys';
import type { CreateSupportTicketFormValues, ReplySupportTicketFormValues } from '@/app/frontend_manager/manager_help_support/support_tickets/schemas/manager_support_tickets.schemas';

/** Carries backend field validationErrors alongside domain error messages for inline RHF mapping. */
export class ManagerSupportValidationError extends ManagerInfrastructureDomainError {
  readonly validationErrors?: ValidationErrorItem[];

  constructor(message: string, validationErrors?: ValidationErrorItem[]) {
    super(message);
    this.name = 'ManagerSupportValidationError';
    this.validationErrors = validationErrors;
  }
}

/**
 * @description Coordinates ticket creation and reply mutations with authoritative error checks and cache reconciliation.
 * @dependencies Uses ManagerSupportTicketsApi, ManagerSupportTicketsQueryKeys, ManagerInfrastructureDomainError, and toast helpers.
 * @edge-case Throws ManagerSupportValidationError on !response.success so failed submissions surface inline/field errors and allow safe retry.
 */
export function useManagerSupportTicketsMutations() {
  const queryClient = useQueryClient();

  const createTicketMutation = useMutation({
    mutationFn: async ({ values, idempotencyKey }: { values: CreateSupportTicketFormValues; idempotencyKey: string }) => {
      const response = await ManagerSupportTicketsApi.createTicket(values, idempotencyKey);
      if (!response.success) {
        throw new ManagerSupportValidationError(response.message || 'Unable to raise support ticket', response.validationErrors);
      }
      return response;
    },
    onSuccess: (res) => {
      ManagerInfrastructureShowSuccessToast(res.message || 'Ticket raised to Admin', 'manager-ticket-success');
      void queryClient.invalidateQueries({ queryKey: ManagerSupportTicketsQueryKeys.all });
    },
    onError: (err) => ManagerInfrastructureShowErrorToast(err, 'manager-ticket-error'),
  });

  const replyTicketMutation = useMutation({
    mutationFn: async ({
      ticketId,
      values,
      idempotencyKey,
    }: {
      ticketId: string;
      values: ReplySupportTicketFormValues;
      idempotencyKey: string;
    }) => {
      const response = await ManagerSupportTicketsApi.sendReply(ticketId, values, idempotencyKey);
      if (!response.success) {
        throw new ManagerSupportValidationError(response.message || 'Unable to send reply', response.validationErrors);
      }
      return response;
    },
    onSuccess: (res) => {
      ManagerInfrastructureShowSuccessToast(res.message || 'Message sent to Admin', 'manager-ticket-reply-success');
      void queryClient.invalidateQueries({ queryKey: ManagerSupportTicketsQueryKeys.all });
    },
    onError: (err) => ManagerInfrastructureShowErrorToast(err, 'manager-ticket-reply-error'),
  });

  return {
    createTicket: createTicketMutation.mutateAsync,
    isCreating: createTicketMutation.isPending,
    sendReply: replyTicketMutation.mutateAsync,
    isReplying: replyTicketMutation.isPending,
  };
}
