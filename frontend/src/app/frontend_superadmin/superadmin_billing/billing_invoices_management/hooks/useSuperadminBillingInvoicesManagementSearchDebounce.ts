'use client';
// DATA FLOW: User invoice search input -> debounced callback -> atomic setParams({ search, page: '1' }) URL update.

import { useCallback, useEffect, useRef, useState } from 'react';

type SetUrlParams = (updates: Record<string, string>) => void;

/**
 * Keeps invoice search input responsive while debouncing URL/API commits by 300ms.
 */
export function useSuperadminBillingInvoicesManagementSearchDebounce(
  committedSearch: string,
  setParams: SetUrlParams,
) {
  const [searchState, setSearchState] = useState({ synced: committedSearch, value: committedSearch });
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentInput = searchState.synced === committedSearch ? searchState.value : committedSearch;

  useEffect(() => () => {
    if (timerRef.current !== null) clearTimeout(timerRef.current);
  }, []);

  const setSearch = useCallback((value: string) => {
    setSearchState({ synced: committedSearch, value });
    if (timerRef.current !== null) clearTimeout(timerRef.current);
    timerRef.current = null;

    if (value === '' || value === committedSearch) {
      if (value !== committedSearch) {
        setParams({ search: value, page: '1' });
      }
      return;
    }

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      setParams({ search: value, page: '1' });
    }, 300);
  }, [committedSearch, setParams]);

  return { search: currentInput, setSearch };
}
