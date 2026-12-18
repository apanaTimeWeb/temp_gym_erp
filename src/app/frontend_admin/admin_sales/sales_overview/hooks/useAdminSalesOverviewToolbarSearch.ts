"use client";
// RESPONSIBILITY: Coordinates toolbar search draft state and debounced URL-query synchronization.
// DATA FLOW: URL search param + input events → useAdminSalesToolbarSearch → debounced setSearch callback.

import { useEffect, useState } from 'react';

interface SearchDraftState {
  readonly value: string;
  readonly syncedFrom: string;
}

/**
 * @description Owns the Sales toolbar local search buffer and 300ms server-search debounce.
 * @dependencies React state/effect primitives and the module-owned search setter.
 * @edge-case Cancels pending searches and mirrors external URL-backed search changes without setState inside effects.
 */
export function useAdminSalesToolbarSearch(search: string, setSearch: (value: string) => void) {
  const [draft, setDraft] = useState<SearchDraftState | null>(null);
  const localSearch = draft !== null && draft.syncedFrom === search ? draft.value : search;

  const setLocalSearch = (value: string) => {
    setDraft({ value, syncedFrom: search });
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (localSearch !== search) setSearch(localSearch);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [localSearch, search, setSearch]);

  return { localSearch, setLocalSearch };
}
