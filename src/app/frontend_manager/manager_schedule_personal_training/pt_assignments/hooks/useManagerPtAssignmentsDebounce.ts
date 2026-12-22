// DATA FLOW: Raw input value → timer delay → debounced value returned to owning hook/component.
'use client';

import { useEffect, useState } from 'react';

const DEFAULT_DEBOUNCE_MS = 300;

/**
 * @description Module-local debounce hook for search inputs (defaults to 300ms per Rule 15).
 * @dependencies React useState/useEffect only.
 * @edge-case Clears pending timer on value/delay change or unmount.
 */
export function useManagerPtAssignmentsDebounce<T>(value: T, delayMs: number = DEFAULT_DEBOUNCE_MS): T {
  const [debounced, setDebounced] = useState<T>(value);

  // EFFECT: Schedules debounced state sync whenever source value or delay changes.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebounced(value);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
