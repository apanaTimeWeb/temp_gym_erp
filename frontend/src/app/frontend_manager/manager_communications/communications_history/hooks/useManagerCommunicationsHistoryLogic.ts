// DATA FLOW: URL-backed search/channel/page + verified scope → History queries → read-only history UI.
'use client';
import { useCallback, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';

import { COMM_ITEMS_PER_PAGE } from '@/app/frontend_manager/manager_communications/communications_history/constants/manager_communications_campaigns_shared.constants';
import { ManagerCommunicationsCampaignsQueryKeys } from '@/app/frontend_manager/manager_communications/communications_history/api/manager_communications_communications_history.query_keys';
import { useManagerCommunicationsCampaignsQueries } from '@/app/frontend_manager/manager_communications/communications_history/hooks/useManagerCommunicationsHistoryQueries';
import { getManagerCommunicationsHistoryErrorMessage } from '@/app/frontend_manager/manager_communications/communications_history/utils/manager_communications_history.domain_error';

const ALLOWED_CHANNELS = new Set(['all', 'email', 'sms', 'whatsapp', 'push']);
const SEARCH_DEBOUNCE_MS = 300;
const MAX_PAGE_PARAM = 10000;

/**
 * @description Coordinates shareable communications-history search (debounced), channel, and pagination state with tenant-scoped queries.
 */
export function useManagerCommunicationsCampaignsLogic() {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
  const router = useRouter();
  const queryClient = useQueryClient();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const requestedPage = Number(searchParams.get('page'));
  const rawPageParam = searchParams.get('page');
  const pageSyntaxValid = rawPageParam === null || /^\d+$/.test(rawPageParam);
  const currentPage = pageSyntaxValid && Number.isSafeInteger(requestedPage) && requestedPage > 0
    ? Math.min(requestedPage, MAX_PAGE_PARAM)
    : 1;

  const urlSearch = searchParams.get('search') ?? '';
  const [prevUrlSearch, setPrevUrlSearch] = useState(urlSearch);
  const [historySearch, setHistorySearch] = useState(urlSearch);
  if (urlSearch !== prevUrlSearch) {
    setPrevUrlSearch(urlSearch);
    setHistorySearch(urlSearch);
  }

  const requestedChannel = (searchParams.get('channel') ?? 'all').toLowerCase();
  const historyChannelFilter = ALLOWED_CHANNELS.has(requestedChannel) ? requestedChannel : 'all';

  const updateURL = useCallback((changes: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(changes).forEach(([key, value]) => (value === null ? params.delete(key) : params.set(key, value)));
    router.replace(params.size ? `${pathname}?${params.toString()}` : pathname, { scroll: false });
  }, [pathname, router, searchParams]);

  // EFFECT: Commit debounced search input to URL only after 300ms idle; cancels immediately on Clear Filters.
  useEffect(() => {
    if (historySearch === urlSearch) return undefined;
    const timer = window.setTimeout(() => {
      updateURL({ search: historySearch.trim() || null, page: null });
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [historySearch, updateURL, urlSearch]);

  const setCurrentPage = useCallback((page: number) => {
    const safePage = Number.isSafeInteger(page) ? Math.min(Math.max(1, page), MAX_PAGE_PARAM) : 1;
    updateURL({ page: safePage > 1 ? String(safePage) : null });
  }, [updateURL]);

  const setHistoryChannelFilter = useCallback((channel: string) => {
    updateURL({ channel: channel === 'all' ? null : channel, page: null });
  }, [updateURL]);

  const resetFilters = useCallback(() => {
    setHistorySearch('');
    updateURL({ search: null, channel: null, page: null });
  }, [updateURL]);

  const {
    scope,
    campaigns,
    campaignsTotal,
    campaignsLoading,
    campaignsError,
    campaignsErrorValue,
    kpis,
    kpisLoading,
    kpisIsError,
    kpisError,
    retryKpis,
    retryCampaigns,
  } = useManagerCommunicationsCampaignsQueries(urlSearch, historyChannelFilter, currentPage);

  const reload = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ManagerCommunicationsCampaignsQueryKeys.scopedAll(scope) });
    await retryCampaigns();
  }, [queryClient, retryCampaigns, scope]);

  const totalPages = Math.max(1, Math.ceil(campaignsTotal / COMM_ITEMS_PER_PAGE));

  return {
    reload,
    kpis,
    kpisLoading,
    kpisIsError,
    kpisErrorMessage: kpisIsError ? getManagerCommunicationsHistoryErrorMessage(kpisError, t('COPY_HISTORY_KPI_ERROR')) : '',
    retryKpis,
    campaignsTotal,
    paginatedCampaigns: campaigns,
    filteredCampaigns: campaigns,
    isPending: campaignsLoading,
    isError: campaignsError,
    errorMessage: campaignsError ? getManagerCommunicationsHistoryErrorMessage(campaignsErrorValue, t('TEXT_GENERIC_ERROR')) : '',
    historySearch,
    setHistorySearch,
    historyChannelFilter,
    setHistoryChannelFilter,
    resetFilters,
    currentPage: Math.min(currentPage, totalPages),
    setCurrentPage,
    totalPages,
  };
}
