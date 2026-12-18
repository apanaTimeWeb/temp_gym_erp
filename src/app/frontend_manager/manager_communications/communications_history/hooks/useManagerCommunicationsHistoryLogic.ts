// DATA FLOW: URL-backed search/channel/page → History queries → read-only history UI.
'use client';
import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useManagerInfrastructureDebounce } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureDebounce';
import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureGetErrorMessage';
import { COMM_ITEMS_PER_PAGE } from '@/app/frontend_manager/manager_communications/communications_history/constants/manager_communications_campaigns_shared.constants';
import { ManagerCommunicationsCampaignsQueryKeys } from '@/app/frontend_manager/manager_communications/communications_history/api/manager_communications_communications_history.query_keys';
import { useManagerCommunicationsCampaignsQueries } from '@/app/frontend_manager/manager_communications/communications_history/hooks/useManagerCommunicationsHistoryQueries';

const ALLOWED_CHANNELS = new Set(['all', 'email', 'sms', 'whatsapp', 'push']);

/**
 * @description Coordinates shareable communications-history search, channel, and pagination state with the history query hook.
 * @dependencies Uses Next.js URL navigation, useManagerInfrastructureDebounce, COMM_ITEMS_PER_PAGE, and query hooks.
 * @edge-case Invalid page/channel values normalize safely; classified backend errors surface via ManagerInfrastructureGetErrorMessage.
 */
export function useManagerCommunicationsCampaignsLogic() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const requestedPage = Number(searchParams.get('page'));
  const currentPage = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? Math.min(requestedPage, 10000) : 1;
  const historySearch = searchParams.get('search') ?? '';
  const requestedChannel = (searchParams.get('channel') ?? 'all').toLowerCase();
  const historyChannelFilter = ALLOWED_CHANNELS.has(requestedChannel) ? requestedChannel : 'all';
  const debouncedSearch = useManagerInfrastructureDebounce(historySearch, 300);

  const updateURL = useCallback((changes: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(changes).forEach(([key, value]) => (value === null ? params.delete(key) : params.set(key, value)));
    router.replace(params.size ? `${pathname}?${params.toString()}` : pathname, { scroll: false });
  }, [pathname, router, searchParams]);

  const setCurrentPage = useCallback((page: number) => updateURL({ page: page > 1 ? String(page) : null }), [updateURL]);
  const setHistorySearch = useCallback((search: string) => updateURL({ search: search || null, page: null }), [updateURL]);
  const setHistoryChannelFilter = useCallback((channel: string) => updateURL({ channel: channel === 'all' ? null : channel, page: null }), [updateURL]);

  const { campaigns, campaignsTotal, campaignsLoading, campaignsError, campaignsErrorValue, kpis, retryCampaigns } =
    useManagerCommunicationsCampaignsQueries(debouncedSearch, historyChannelFilter, currentPage);

  const reload = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ManagerCommunicationsCampaignsQueryKeys.all });
    await retryCampaigns();
  }, [queryClient, retryCampaigns]);

  return {
    reload,
    kpis,
    campaignsTotal,
    paginatedCampaigns: campaigns,
    filteredCampaigns: campaigns,
    isPending: campaignsLoading,
    isError: campaignsError,
    errorMessage: campaignsError ? ManagerInfrastructureGetErrorMessage(campaignsErrorValue, '') : '',
    historySearch,
    setHistorySearch,
    historyChannelFilter,
    setHistoryChannelFilter,
    currentPage,
    setCurrentPage,
    totalPages: Math.max(1, Math.ceil(campaignsTotal / COMM_ITEMS_PER_PAGE)),
  };
}
