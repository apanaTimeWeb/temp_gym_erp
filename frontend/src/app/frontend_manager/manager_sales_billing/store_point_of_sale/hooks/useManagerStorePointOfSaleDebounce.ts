// DATA FLOW: Raw input value → delayed debounced value → POS product query parameter.
'use client';

import { useEffect, useState } from 'react';

/** @description Module-local debounce hook (>=300ms default) for store_point_of_sale search inputs. */
export function useManagerStorePointOfSaleDebounce<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState<T>(value);

  // EFFECT: Schedules debounced state sync and clears stale timers on rapid input or unmount.
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
