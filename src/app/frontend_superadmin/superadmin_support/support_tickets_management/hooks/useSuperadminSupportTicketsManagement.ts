'use client';
// DATA FLOW: Session scope & Zustand filters -> useSuperadminSupportTicketsManagement -> Tickets API.
// RESPONSIBILITY: Provide actor/tenant-scoped ticket list/query state for the Superadmin Tickets surface.

import { useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';

import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { usePermissions } from '@/lib/usePermissions';

import { ticketsApi } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/api/superadmin_support_tickets_management_api_crud.api';
import {
  buildSuperadminSupportTicketsScopeKey,
  SUPERADMIN_SUPPORT_TICKETS_QUERY_KEYS,
} from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/api/superadmin_support_tickets_management.query_keys';
import { SUPERADMIN_SUPPORT_TICKETS_ALL_FILTER } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/constants/superadmin_support_tickets_management.constants';
import { useSuperadminSupportTicketsManagementStore } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/state/useSuperadminSupportTicketsManagementStore';
import { createSuperadminSupportTicketsFormApiError } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/utils/SuperadminSupportTicketsManagementFormApiErrors';

const ITEMS_PER_PAGE = 10;

export function useSuperadminSupportTicketsManagement() {
  const { user } = usePermissions();
  const { search, statusFilter, priorityFilter, currentPage } = useSuperadminSupportTicketsManagementStore();
  const debouncedSearch = useDebouncedValue(search, 300);
  const scope = useMemo(
    () => ({
      tenantId: user?.tenantId ?? null,
      userId: user?.id ?? null,
      role: user?.role ?? null,
    }),
    [user?.id, user?.role, user?.tenantId],
  );
  const scopeKey = useMemo(
    () => buildSuperadminSupportTicketsScopeKey(scope),
    [scope],
  );
  const queryParams = useMemo(() => {
    const params: Record<string, string> = {
      page: String(currentPage),
      limit: String(ITEMS_PER_PAGE),
    };
    if (debouncedSearch) params.search = debouncedSearch;
    if (statusFilter && statusFilter !== SUPERADMIN_SUPPORT_TICKETS_ALL_FILTER) params.status = statusFilter;
    if (priorityFilter && priorityFilter !== SUPERADMIN_SUPPORT_TICKETS_ALL_FILTER) params.priority = priorityFilter;
    return params;
  }, [debouncedSearch, statusFilter, priorityFilter, currentPage]);

  const { data: apiResponse, isPending, isError, refetch } = useQuery({
    queryKey: SUPERADMIN_SUPPORT_TICKETS_QUERY_KEYS.scopedList(scope, queryParams),
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryKey[2] === scopeKey ? previousData : undefined,
    queryFn: async () => {
      const response = await ticketsApi.fetchTickets(queryParams);
      if (!response.success) throw createSuperadminSupportTicketsFormApiError(response);
      return response;
    },
  });

  const paginatedTickets = apiResponse?.data || [];
  const totalItems = apiResponse?.meta?.total || paginatedTickets.length;
  const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE) || 1;
  return { isPending, isError, refetch, totalPages, paginatedTickets };
}
