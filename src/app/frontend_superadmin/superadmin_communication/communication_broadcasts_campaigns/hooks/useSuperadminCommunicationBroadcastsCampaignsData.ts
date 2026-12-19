'use client';
// DATA FLOW: Session scope & URL params -> useSuperadminCommunicationBroadcastsCampaignsData -> Broadcasts API -> consuming UI.
// RESPONSIBILITY: Owns actor/tenant-scoped broadcast and tenant server state with debounced URL filters.

import { useEffect, useMemo, useState } from 'react';

import { useQuery } from '@tanstack/react-query';

import { useUrlState } from '@/hooks/useUrlState';
import { usePermissions } from '@/lib/usePermissions';

import { broadcastsApi } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/api/superadmin_communication_broadcasts_campaigns.api';
import {
  buildSuperadminCommunicationBroadcastsScopeKey,
  SUPERADMIN_COMMUNICATION_BROADCASTS_QUERY_KEYS,
} from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/api/superadmin_communication_broadcasts_campaigns.query_keys';
import { SUPERADMIN_BROADCAST_STATUS_FILTER_CODES } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/constants/superadmin_communication_broadcasts_campaigns_broadcast.constants';
import { createSuperadminCommunicationBroadcastsCampaignsFormApiError } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/utils/SuperadminCommunicationBroadcastsCampaignsFormApiErrors';

import type { Broadcast, SuperadminCommunicationBroadcastsTenant, BroadcastStatusFilter } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/types/superadmin_communication_broadcasts_campaigns.types';

/**
 * @description Manages actor/tenant-scoped broadcasts queries, URL filters, and pagination.
 * @edge-case Retains previous list rows only when previousQuery?.queryKey[1] matches the active scope.
 */
export const useSuperadminCommunicationBroadcastsCampaignsData = () => {
  const { user } = usePermissions();
  const { getParam, setParam } = useUrlState();
  const scope = useMemo(
    () => ({
      tenantId: user?.tenantId ?? null,
      userId: user?.id ?? null,
      role: user?.role ?? null,
    }),
    [user?.id, user?.role, user?.tenantId],
  );
  const scopeKey = useMemo(
    () => buildSuperadminCommunicationBroadcastsScopeKey(scope),
    [scope],
  );

  const committedSearchQuery = getParam('search', '').slice(0, 200);
  const [searchDraft, setSearchDraft] = useState<{ base: string; value: string } | null>(null);
  const draftSearchQuery = searchDraft && searchDraft.base === committedSearchQuery ? searchDraft.value : committedSearchQuery;

  // EFFECT INTENT: debounces user search input (>=300ms) before syncing to URL query parameters.
  useEffect(() => {
    if (draftSearchQuery === committedSearchQuery) return;
    const timeoutId = window.setTimeout(() => {
      setParam('search', draftSearchQuery.trim().slice(0, 200));
      setParam('page', '1');
    }, 300);
    return () => window.clearTimeout(timeoutId);
  }, [draftSearchQuery, committedSearchQuery, setParam]);
  const searchQuery = draftSearchQuery;
  const rawStatus = getParam('status', SUPERADMIN_BROADCAST_STATUS_FILTER_CODES.ALL);
  const statusFilter = (Object.values(SUPERADMIN_BROADCAST_STATUS_FILTER_CODES) as string[]).includes(rawStatus)
    ? rawStatus as BroadcastStatusFilter
    : SUPERADMIN_BROADCAST_STATUS_FILTER_CODES.ALL as BroadcastStatusFilter;
  const rawPage = Number(getParam('page', '1'));
  const currentPage = Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const pageSize = 10;
  const setSearchQuery = (val: string) => setSearchDraft({ base: committedSearchQuery, value: val.slice(0, 200) });
  const setStatusFilter = (val: BroadcastStatusFilter) => { setParam('status', val); setParam('page', '1'); };
  const setCurrentPage = (val: number) => setParam('page', String(Number.isSafeInteger(val) && val > 0 ? val : 1));
  const queryParams = useMemo(() => {
    const params: Record<string, string> = {};
    if (committedSearchQuery) params.search = committedSearchQuery;
    if (statusFilter !== SUPERADMIN_BROADCAST_STATUS_FILTER_CODES.ALL) params.status = statusFilter;
    params.page = String(currentPage);
    params.limit = String(pageSize);
    return params;
  }, [committedSearchQuery, statusFilter, currentPage]);
  const queryKey = useMemo(
    () => SUPERADMIN_COMMUNICATION_BROADCASTS_QUERY_KEYS.scopedList(scope, queryParams),
    [scope, queryParams],
  );
  const { data: broadcastsRes, status, error, refetch: retryBroadcasts } = useQuery({
    queryKey,
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryKey[1] === scopeKey ? previousData : undefined,
    queryFn: async () => {
      const response = await broadcastsApi.fetchBroadcasts(queryParams);
      if (!response.success) throw createSuperadminCommunicationBroadcastsCampaignsFormApiError(response);
      return response;
    },
  });
  const { data: gymsRes, error: gymsError, refetch: retryGyms } = useQuery({
    queryKey: SUPERADMIN_COMMUNICATION_BROADCASTS_QUERY_KEYS.scopedTenants(scope),
    queryFn: async () => {
      const response = await broadcastsApi.fetchTenants();
      if (!response.success) throw createSuperadminCommunicationBroadcastsCampaignsFormApiError(response);
      return response;
    },
  });
  const broadcasts = useMemo(() => (broadcastsRes?.data as Broadcast[]) ?? [], [broadcastsRes]);
  const gyms = useMemo(() => (gymsRes?.data as SuperadminCommunicationBroadcastsTenant[]) ?? [], [gymsRes]);
  return {
    broadcasts,
    gyms,
    status,
    error,
    retryBroadcasts,
    gymsError,
    retryGyms,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    currentPage,
    pageSize,
    totalPages: Math.max(1, Math.ceil(Number((broadcastsRes as { meta?: { total?: number } } | undefined)?.meta?.total ?? broadcasts.length) / pageSize)),
    setCurrentPage,
  };
};
