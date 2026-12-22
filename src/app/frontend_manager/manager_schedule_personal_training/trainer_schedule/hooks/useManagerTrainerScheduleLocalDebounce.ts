// DATA FLOW: Raw search value → debounce timer → debounced value for URL/query identity.
'use client';

import { useEffect, useState } from 'react';

const DEFAULT_DEBOUNCE_MS = 300;

/**
 * @description Module-local debounce hook (defaults to 300ms per Rule 15), replacing manager_infrastructure re-export.
 * @dependencies React useState/useEffect only.
 * @edge-case Clears pending timer on value/delay changes or unmount.
 */
export function useManagerTrainerScheduleDebounce<T>(value: T, delayMs: number = DEFAULT_DEBOUNCE_MS): T {
  const [debounced, setDebounced] = useState<T>(value);

  // EFFECT: Schedules debounced state sync whenever value or delayMs changes.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebounced(value);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

/** Backwards-compatible alias for existing imports. */
export const useManagerInfrastructureDebounce = useManagerTrainerScheduleDebounce;
