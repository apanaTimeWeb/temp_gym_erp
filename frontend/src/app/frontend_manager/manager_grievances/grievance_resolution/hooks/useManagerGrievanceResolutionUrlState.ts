// DATA FLOW: URL parameters and user input → derived module state → consuming module-owned UI.
"use client";

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useState } from 'react';

import { MANAGER_GRIEVANCE_RESOLUTION_SEARCH_QUERY_PARAM } from '@/app/frontend_manager/manager_grievances/grievance_resolution/constants/manager_grievance_resolution.constants';

/**
 * @description Owns the shareable grievance search and filter state in the URL so refresh, deep links, and browser navigation preserve active filters.
 * @dependencies Uses Next.js router/search-param infrastructure and module-owned query parameter constants.
 * @edge-case Preserves unrelated query parameters and syncs local search input during navigation without effect-driven setState loops.
 */
export function useManagerGrievanceResolutionUrlState() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const paramSearch = searchParams.get(MANAGER_GRIEVANCE_RESOLUTION_SEARCH_QUERY_PARAM) || '';
  const [search, setSearchState] = useState(paramSearch);
  const [prevParamSearch, setPrevParamSearch] = useState(paramSearch);
  if (paramSearch !== prevParamSearch) {
    setPrevParamSearch(paramSearch);
    setSearchState(paramSearch);
  }
  const status = searchParams.get('status') || 'ALL';
  const category = searchParams.get('category') || 'ALL';
  const date = searchParams.get('date') || 'all';

  const setParam = useCallback((key: string, value: string | null) => {
    const nextParams = new URLSearchParams(searchParams.toString());
    if (value && value !== 'ALL' && value !== 'all') {
      nextParams.set(key, value);
    } else {
      nextParams.delete(key);
    }
    const nextQuery = nextParams.toString();
    router.replace(nextQuery ? `${pathname}?${nextQuery}` : pathname, { scroll: false });
  }, [pathname, router, searchParams]);

  const setSearch = useCallback((value: string) => {
    const trimmed = value.trim();
    setSearchState(value);
    setParam(MANAGER_GRIEVANCE_RESOLUTION_SEARCH_QUERY_PARAM, trimmed || null);
  }, [setParam]);

  const setStatus = useCallback((value: string) => setParam('status', value), [setParam]);
  const setCategory = useCallback((value: string) => setParam('category', value), [setParam]);
  const setDate = useCallback((value: string) => setParam('date', value), [setParam]);

  return { search, setSearch, status, setStatus, category, setCategory, date, setDate };
}
