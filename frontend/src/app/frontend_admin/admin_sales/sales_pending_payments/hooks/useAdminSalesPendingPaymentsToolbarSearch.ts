"use client";
// RESPONSIBILITY: Owns the Sales pending-payments toolbar local search buffer and 300ms server-search debounce.
// DATA FLOW: URL search state + user typing → useAdminSalesToolbarSearch → debounced setSearch callback.

import { useCallback, useEffect, useState } from 'react';

interface SearchDraftState {
  baseSearch: string;
  value: string;
}

/**
 * @description Owns the Sales toolbar local search buffer and 300ms server-search debounce.
 * @dependencies React state/effect primitives and the module-owned search setter.
 * @edge-case Cancels pending searches and mirrors external URL-backed search changes without effect-driven state resets.
 */
export function useAdminSalesToolbarSearch(search: string, setSearch: (value: string) => void) {
  const [draft, setDraft] = useState<SearchDraftState | null>(null);
  const localSearch = draft && draft.baseSearch === search ? draft.value : search;

  const setLocalSearch = useCallback((value: string) => {
    setDraft({ baseSearch: search, value });
  }, [search]);

  useEffect(() => {
    if (!draft || draft.baseSearch !== search || draft.value === search) return;
    const timer = window.setTimeout(() => {
      setSearch(draft.value);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [draft, search, setSearch]);

  return { localSearch, setLocalSearch };
}
