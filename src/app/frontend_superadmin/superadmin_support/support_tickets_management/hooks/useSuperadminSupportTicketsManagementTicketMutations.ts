'use client';

// DATA FLOW: Inputs enter useSuperadminSupportTicketsManagementTicketMutations, flow through its feature-owned state/API dependencies, and return typed UI state/actions to the owning Superadmin feature.
// RESPONSIBILITY: Owns Superadmin ticket close and assignment mutations; UI components consume only typed mutation actions.

import { useMemo, useRef } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';

import { ticketsApi } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/api/superadmin_support_tickets_management_api_crud.api';
import { SUPERADMIN_SUPPORT_TICKETS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/api/superadmin_support_tickets_management.query_keys';
import { TicketAssigneeInputSchema } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/schemas/superadmin_support_tickets_management_types.schemas';
import { createSuperadminSupportTicketsFormApiError } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/utils/SuperadminSupportTicketsManagementFormApiErrors';

import type { TicketAssigneeInput } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/types/superadmin_support_tickets_management.types';

/**
 * @description Own close and assignment server mutations for the Tickets feature.
 * @dependencies Validated ticket identifiers and assignee values.
 * @edge-case Reconciles the module's list/detail Query cache only after authoritative success; preserves idempotency key on retry.
 */
export function useSuperadminSupportTicketsManagementTicketMutations() {
  const { user } = usePermissions();
  const queryClient = useQueryClient();
  const scope = useMemo(
    () => ({
      tenantId: user?.tenantId ?? null,
      userId: user?.id ?? null,
      role: user?.role ?? null,
    }),
    [user?.id, user?.role, user?.tenantId],
  );
  const idempotencyKeysRef = useRef(new Map<string, string>());
  const getKey = (keyScope: string) =>
    idempotencyKeysRef.current.get(keyScope) ??
    (() => {
      const key = crypto.randomUUID();
      idempotencyKeysRef.current.set(keyScope, key);
      return key;
    })();
  const clearKey = (keyScope: string) => idempotencyKeysRef.current.delete(keyScope);

  const reconcile = async (ticketId: string) => {
    await queryClient.invalidateQueries({ queryKey: SUPERADMIN_SUPPORT_TICKETS_QUERY_KEYS.scopedAll(scope) });
    await queryClient.invalidateQueries({ queryKey: SUPERADMIN_SUPPORT_TICKETS_QUERY_KEYS.scopedDetail(scope, ticketId) });
  };

  const closeMutation = useMutation({
    mutationFn: async (ticketId: string) => {
      const response = await ticketsApi.closeTicket(ticketId, getKey(`close:${ticketId}`));
      if (!response.success || !response.data) throw createSuperadminSupportTicketsFormApiError(response);
      return response;
    },
    onSuccess: async (_response, ticketId) => {
      await reconcile(ticketId);
      clearKey(`close:${ticketId}`);
    },
  });

  const assignMutation = useMutation({
    mutationFn: async ({ ticketId, input }: { ticketId: string; input: TicketAssigneeInput }) => {
      const validated = TicketAssigneeInputSchema.parse(input);
      const normalizedAssignee = validated.assignee.trim().toLowerCase();
      const response = await ticketsApi.assignTicket(
        ticketId,
        validated.assignee.trim(),
        getKey(`assign:${ticketId}:${normalizedAssignee}`),
      );
      if (!response.success || !response.data) throw createSuperadminSupportTicketsFormApiError(response);
      return response;
    },
    onSuccess: async (_response, variables) => {
      await reconcile(variables.ticketId);
      clearKey(`assign:${variables.ticketId}:${variables.input.assignee.trim().toLowerCase()}`);
    },
  });

  return {
    closeTicket: closeMutation.mutateAsync,
    isClosing: closeMutation.isPending,
    closeError: closeMutation.error,
    assignTicket: assignMutation.mutateAsync,
    isAssigning: assignMutation.isPending,
    assignError: assignMutation.error,
  };
}
