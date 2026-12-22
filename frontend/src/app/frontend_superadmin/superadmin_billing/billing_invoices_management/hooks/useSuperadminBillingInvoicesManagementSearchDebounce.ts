'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type SetUrlParam = (key: string, value: string) => void;

/**
 * Keeps invoice search input responsive while debouncing URL/API commits by 300ms.
 */
export function useSuperadminBillingInvoicesManagementSearchDebounce(
  committedSearch: string,
  setParam: SetUrlParam,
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
        setParam('search', value);
        setParam('page', '1');
      }
      return;
    }

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      setParam('search', value);
      setParam('page', '1');
    }, 300);
  }, [committedSearch, setParam]);

  return { search: currentInput, setSearch };
}
