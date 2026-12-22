// DATA FLOW: URL query state + verified session scope → Inbox queries + mutations → notifications UI.
'use client';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';

import { useManagerInfrastructureDebounce } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureDebounce';

import {
  NOTIFICATION_ALL_FILTER,
  NOTIFICATION_PRIORITY_OPTIONS,
  NOTIFICATION_STATUS_OPTIONS,
  NOTIFICATION_TYPE_OPTIONS,
} from '@/app/frontend_manager/manager_communications/notifications_inbox/constants/manager_notifications_inbox_shared.constants';
import { useManagerNotificationsInboxMutations } from '@/app/frontend_manager/manager_communications/notifications_inbox/hooks/useManagerNotificationsInboxMutations';
import { useManagerNotificationsInboxQueries } from '@/app/frontend_manager/manager_communications/notifications_inbox/hooks/useManagerNotificationsInboxQueries';
import { getManagerNotificationsInboxErrorMessage } from '@/app/frontend_manager/manager_communications/notifications_inbox/utils/manager_notifications_inbox.domain_error';
import type { ManagerNotificationsInboxViewModel } from '@/app/frontend_manager/manager_communications/notifications_inbox/types/manager_notifications_inbox_view_model.types';

/**
 * @description Coordinates shareable notification filters, PII-free debounced search, tenant-scoped queries, and isolated retries.
 */
export function useManagerNotificationsInboxLogic(): ManagerNotificationsInboxViewModel {
  const t = useTranslations('MANAGER_NOTIFICATIONS_INBOX');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState('');
  const requestedType = searchParams.get('type') || NOTIFICATION_ALL_FILTER;
  const requestedPriority = searchParams.get('priority') || NOTIFICATION_ALL_FILTER;
  const requestedStatus = searchParams.get('status') || NOTIFICATION_ALL_FILTER;
  const typeFilter = (NOTIFICATION_TYPE_OPTIONS as string[]).includes(requestedType) ? requestedType : NOTIFICATION_ALL_FILTER;
  const priorityFilter = (NOTIFICATION_PRIORITY_OPTIONS as string[]).includes(requestedPriority) ? requestedPriority : NOTIFICATION_ALL_FILTER;
  const statusFilter = (NOTIFICATION_STATUS_OPTIONS as string[]).includes(requestedStatus) ? requestedStatus : NOTIFICATION_ALL_FILTER;
  const debouncedSearch = useManagerInfrastructureDebounce(search, 300);

  const setUrlParam = useCallback((key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (!value || (key !== 'search' && value === NOTIFICATION_ALL_FILTER)) params.delete(key);
    else params.set(key, value);
    router.replace(params.size ? `${pathname}?${params.toString()}` : pathname, { scroll: false });
  }, [pathname, router, searchParams]);

  const resetFilters = useCallback(() => {
    setSearch('');
    const params = new URLSearchParams(searchParams.toString());
    params.delete('type');
    params.delete('priority');
    params.delete('status');
    params.delete('search');
    router.replace(params.size ? `${pathname}?${params.toString()}` : pathname, { scroll: false });
  }, [pathname, router, searchParams]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    typeFilter !== NOTIFICATION_ALL_FILTER ||
    priorityFilter !== NOTIFICATION_ALL_FILTER ||
    statusFilter !== NOTIFICATION_ALL_FILTER;

  const queryParams = useMemo(
    () => ({ search: debouncedSearch, type: typeFilter, priority: priorityFilter, status: statusFilter }),
    [debouncedSearch, priorityFilter, statusFilter, typeFilter],
  );
  const { scope, listQuery, kpiQuery } = useManagerNotificationsInboxQueries(queryParams);
  const notificationMutations = useManagerNotificationsInboxMutations(scope);

  return {
    notifications: listQuery.data?.notifications ?? [],
    kpis: kpiQuery.data ?? null,
    isPending: listQuery.isPending,
    isError: listQuery.isError,
    errorMessage: listQuery.error ? getManagerNotificationsInboxErrorMessage(listQuery.error, t('TEXT_GENERIC_ERROR')) : '',
    kpiPending: kpiQuery.isPending,
    kpiError: kpiQuery.error ? getManagerNotificationsInboxErrorMessage(kpiQuery.error, t('COPY_KPI_ERROR')) : '',
    saving: notificationMutations.saving,
    search,
    setSearch,
    typeFilter,
    setTypeFilter: (value) => setUrlParam('type', value),
    priorityFilter,
    setPriorityFilter: (value) => setUrlParam('priority', value),
    statusFilter,
    setStatusFilter: (value) => setUrlParam('status', value),
    hasActiveFilters,
    resetFilters,
    handleMarkRead: notificationMutations.handleMarkRead,
    handleMarkAllRead: notificationMutations.handleMarkAllRead,
    handleDelete: notificationMutations.handleDelete,
    retryKpis: async () => { await kpiQuery.refetch(); },
    retryList: async () => { await listQuery.refetch(); },
    reload: async () => { await Promise.all([listQuery.refetch(), kpiQuery.refetch()]); },
  };
}
