'use client';

import { useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';

import { ticketsApi } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/api/superadmin_support_tickets_management_api_crud.api';
import { SUPERADMIN_SUPPORT_TICKETS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/api/superadmin_support_tickets_management.query_keys';
import { createSuperadminSupportTicketsFormApiError } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/utils/SuperadminSupportTicketsManagementFormApiErrors';

/** Fetches single ticket detail under the active actor/tenant query scope. */
export function useSuperadminSupportTicketsManagementDetail(ticketId: string | null) {
  const { user } = usePermissions();
  const scope = useMemo(
    () => ({
      tenantId: user?.tenantId ?? null,
      userId: user?.id ?? null,
      role: user?.role ?? null,
    }),
    [user?.id, user?.role, user?.tenantId],
  );
  return useQuery({
    queryKey: SUPERADMIN_SUPPORT_TICKETS_QUERY_KEYS.scopedDetail(scope, ticketId ?? ''),
    queryFn: async () => {
      const response = await ticketsApi.fetchTicketById(ticketId!);
      if (!response.success) throw createSuperadminSupportTicketsFormApiError(response);
      return response;
    },
    enabled: Boolean(ticketId),
  });
}
