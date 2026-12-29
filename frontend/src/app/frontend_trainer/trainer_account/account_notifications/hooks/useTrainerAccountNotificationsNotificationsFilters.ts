"use client";
// RESPONSIBILITY: Manages URL-synced read/type filters and debounced search state for trainer notifications.
// DATA FLOW: URL SearchParams <-> debounced local search + filter/type setters -> active query filters.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { useTrainerAccountNotificationsDebounce } from '@/app/frontend_trainer/trainer_account/account_notifications/hooks/useTrainerAccountNotificationsDebounce';
import type {
  TrainerNotificationsCategoryFilter,
  TrainerNotificationsReadFilter,
} from '@/app/frontend_trainer/trainer_account/account_notifications/types/TrainerAccountNotificationsNotificationsTypes';

function resolveTypeFilter(raw: string | null): TrainerNotificationsCategoryFilter {
  if (raw === 'MEMBER' || raw === 'WORKOUT' || raw === 'ATTENDANCE' || raw === 'SYSTEM') return raw;
  return 'ALL';
}

export function useTrainerAccountNotificationsFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [localSearch, setLocalSearch] = useState(() => searchParams?.get('search') ?? '');
  const debouncedSearch = useTrainerAccountNotificationsDebounce(localSearch, 300);

  const readFilter: TrainerNotificationsReadFilter = searchParams?.get('filter') === 'unread' ? 'unread' : 'all';
  const typeFilter = resolveTypeFilter(searchParams?.get('type') ?? null);
  const activeFilters = useMemo(
    () => ({ filter: readFilter, type: typeFilter, search: debouncedSearch.trim() }),
    [debouncedSearch, readFilter, typeFilter],
  );

  const updateUrlParam = useCallback((key: string, value: string, defaultValue: string) => {
    const params = new URLSearchParams(searchParams?.toString() ?? '');
    if (!value || value === defaultValue) params.delete(key);
    else params.set(key, value);
    router.replace(params.size ? `${pathname}?${params.toString()}` : pathname, { scroll: false });
  }, [pathname, router, searchParams]);

  // Effect contract: sync debounced search query to URL once stabilized while preserving manual Clear Filters resets.
  useEffect(() => {
    const urlSearch = searchParams?.get('search') ?? '';
    if (debouncedSearch === localSearch && debouncedSearch !== urlSearch) {
      updateUrlParam('search', debouncedSearch.trim(), '');
    }
  }, [debouncedSearch, localSearch, searchParams, updateUrlParam]);

  const clearFilters = useCallback(() => {
    setLocalSearch('');
    const params = new URLSearchParams(searchParams?.toString() ?? '');
    params.delete('search');
    params.delete('filter');
    params.delete('type');
    router.replace(params.size ? `${pathname}?${params.toString()}` : pathname, { scroll: false });
  }, [pathname, router, searchParams]);

  return {
    readFilter,
    typeFilter,
    activeFilters,
    searchQuery: localSearch,
    debouncedSearchQuery: debouncedSearch,
    setSearchQuery: setLocalSearch,
    setReadFilter: (v: TrainerNotificationsReadFilter) => updateUrlParam('filter', v, 'all'),
    setTypeFilter: (v: TrainerNotificationsCategoryFilter) => updateUrlParam('type', v, 'ALL'),
    clearFilters,
  };
}
