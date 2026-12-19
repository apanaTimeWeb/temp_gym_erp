'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type SetUrlParam = (key: string, value: string) => void;

/**
 * Keeps the Plans search field responsive and delays URL/query commits by 300 ms.
 * This hook deliberately does not introduce pagination or page-reset behavior absent from the Plans contract.
 */
export function useSuperadminBillingPlansManagementSearchDebounce(
  committedSearch: string,
  setParam: SetUrlParam,
) {
  const [draft, setDraft] = useState<{ base: string; value: string } | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const search = draft !== null && draft.base === committedSearch ? draft.value : committedSearch;

  useEffect(() => {
    if (timerRef.current !== null) clearTimeout(timerRef.current);
    timerRef.current = null;
  }, [committedSearch]);

  useEffect(() => () => {
    if (timerRef.current !== null) clearTimeout(timerRef.current);
  }, []);

  const setSearch = useCallback((value: string) => {
    setDraft({ base: committedSearch, value });
    if (timerRef.current !== null) clearTimeout(timerRef.current);
    timerRef.current = null;

    if (value === committedSearch) return;

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      setParam('search', value);
    }, 300);
  }, [committedSearch, setParam]);

  return { search, setSearch };
}
