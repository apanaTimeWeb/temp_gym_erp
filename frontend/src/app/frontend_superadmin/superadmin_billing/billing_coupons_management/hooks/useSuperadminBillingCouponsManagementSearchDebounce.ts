'use client';
// DATA FLOW: User search input -> 300ms debounced callback -> atomic setParams({ search, page: '1' }) URL update.

import { useCallback, useEffect, useRef, useState } from 'react';

type SetUrlParams = (updates: Record<string, string | null>) => void;

/**
 * Keeps the coupons input responsive while limiting URL/query commits to one per 300 ms.
 * The search commit and page reset remain feature-local to preserve coupon pagination behavior.
 */
export function useSuperadminBillingCouponsManagementSearchDebounce(
  committedSearch: string,
  setParams: SetUrlParams,
) {
  const [searchQuery, setSearchQueryState] = useState(committedSearch);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingCommitRef = useRef<string | null>(null);

  useEffect(() => {
    if (pendingCommitRef.current === committedSearch) {
      pendingCommitRef.current = null;
      return;
    }

    setSearchQueryState(committedSearch);
    if (timerRef.current !== null) clearTimeout(timerRef.current);
    timerRef.current = null;
    pendingCommitRef.current = null;
  }, [committedSearch]);

  useEffect(() => () => {
    if (timerRef.current !== null) clearTimeout(timerRef.current);
  }, []);

  const setSearchQuery = useCallback((value: string) => {
    setSearchQueryState(value);
    if (timerRef.current !== null) clearTimeout(timerRef.current);
    timerRef.current = null;

    if (value === committedSearch && pendingCommitRef.current === null) return;

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      pendingCommitRef.current = value;
      setParams({ search: value, page: '1' });
    }, 300);
  }, [committedSearch, setParams]);

  return { searchQuery, setSearchQuery };
}
