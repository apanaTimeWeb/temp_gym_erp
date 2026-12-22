'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type SetUrlParam = (key: string, value: string) => void;

/**
 * Keeps Health Report search input responsive while debouncing URL query commits by 300 ms.
 */
export function useSuperadminAnalyticsReportsHealthSearchDebounce(
  committedSearch: string,
  setParam: SetUrlParam,
) {
  const [searchQuery, setSearchQueryState] = useState(committedSearch);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingCommitRef = useRef<string | null>(null);

  // EFFECT INTENT: Sync external URL search resets back into local input unless initiated locally.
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

  // EFFECT INTENT: Cancel any pending debounce timeout on unmount.
  useEffect(() => () => {
    if (timerRef.current !== null) clearTimeout(timerRef.current);
  }, []);

  const setSearch = useCallback(
    (value: string) => {
      setSearchQueryState(value);
      if (timerRef.current !== null) clearTimeout(timerRef.current);
      timerRef.current = null;

      if (value === committedSearch && pendingCommitRef.current === null) return;

      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        pendingCommitRef.current = value;
        setParam('search', value);
      }, 300);
    },
    [committedSearch, setParam],
  );

  return { searchQuery, setSearch };
}
