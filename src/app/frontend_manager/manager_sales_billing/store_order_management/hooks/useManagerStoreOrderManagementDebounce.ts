// DATA FLOW: Raw input value → delayed debounced value → query hook parameter.
'use client';

import { useEffect, useState } from 'react';

/**
 * @description Module-local debounce hook (>=300ms default) for store_order_management search inputs.
 * @dependencies React `useState` / `useEffect`.
 */
export function useManagerStoreOrderManagementDebounce<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState<T>(value);

  // EFFECT: Schedules debounced state sync and clears stale timers on rapid input or unmount.
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
