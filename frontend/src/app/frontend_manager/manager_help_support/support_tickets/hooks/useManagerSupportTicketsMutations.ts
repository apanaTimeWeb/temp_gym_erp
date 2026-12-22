// DATA FLOW: User intent → this module mutation hook → live backend API → scoped cache invalidation → consuming module UI.
'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerSupportTicketsApi } from '@/app/frontend_manager/manager_help_support/support_tickets/api/manager_support_tickets.api';
import { ManagerSupportTicketsQueryKeys } from '@/app/frontend_manager/manager_help_support/support_tickets/api/manager_support_tickets.query_keys';
import type { CreateSupportTicketFormValues, ReplySupportTicketFormValues } from '@/app/frontend_manager/manager_help_support/support_tickets/schemas/manager_support_tickets.schemas';
import { ManagerSupportTicketsDomainError } from '@/app/frontend_manager/manager_help_support/support_tickets/utils/ManagerSupportTicketsDomainError';
import { showManagerSupportTicketsErrorToast, showManagerSupportTicketsSuccessToast } from '@/app/frontend_manager/manager_help_support/support_tickets/utils/ManagerSupportTicketsErrorToast';

/** Preserved alias carrying backend field validationErrors alongside safe domain error messages. */
export const ManagerSupportValidationError = ManagerSupportTicketsDomainError;

/**
 * @description Coordinates ticket creation and reply mutations with authoritative error checks and scoped cache invalidation.
 * @dependencies Uses ManagerSupportTicketsApi, ManagerSupportTicketsQueryKeys, usePermissions(), ManagerSupportTicketsDomainError, and sonner toast helpers.
 * @edge-case Throws ManagerSupportTicketsDomainError on !response.success so failed submissions surface inline/field errors and preserve drafts.
 */
export function useManagerSupportTicketsMutations() {
  const t = useTranslations('MANAGER_SUPPORT_TICKETS');
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const scope = {
    tenantId: user?.tenantId ?? null,
    branchId: null,
    userId: user?.id ?? null,
  };

  const createTicketMutation = useMutation({
    mutationFn: async ({ values, idempotencyKey }: { values: CreateSupportTicketFormValues; idempotencyKey: string }) => {
      const response = await ManagerSupportTicketsApi.createTicket(values, idempotencyKey);
      if (!response.success) {
        throw new ManagerSupportTicketsDomainError(
          response.message || t('TEXT_GENERIC_ERROR'),
          response.validationErrors,
          response.statusCode,
        );
      }
      return response;
    },
    onSuccess: (res) => {
      showManagerSupportTicketsSuccessToast(res.message || t('CREATE_TICKET'), 'manager-ticket-success');
      void queryClient.invalidateQueries({ queryKey: ManagerSupportTicketsQueryKeys.scopedAll(scope) });
    },
    onError: (err) => showManagerSupportTicketsErrorToast(err, 'manager-ticket-error', t('TEXT_GENERIC_ERROR')),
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
        throw new ManagerSupportTicketsDomainError(
          response.message || t('TEXT_GENERIC_ERROR'),
          response.validationErrors,
          response.statusCode,
        );
      }
      return response;
    },
    onSuccess: (res) => {
      showManagerSupportTicketsSuccessToast(res.message || t('DRAWER_SEND_REPLY'), 'manager-ticket-reply-success');
      void queryClient.invalidateQueries({ queryKey: ManagerSupportTicketsQueryKeys.scopedAll(scope) });
    },
    onError: (err) => showManagerSupportTicketsErrorToast(err, 'manager-ticket-reply-error', t('TEXT_GENERIC_ERROR')),
  });

  return {
    createTicket: createTicketMutation.mutateAsync,
    isCreating: createTicketMutation.isPending,
    sendReply: replyTicketMutation.mutateAsync,
    isReplying: replyTicketMutation.isPending,
  };
}
