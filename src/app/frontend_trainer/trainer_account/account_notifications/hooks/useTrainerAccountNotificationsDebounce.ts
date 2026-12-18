"use client";
// DATA FLOW: Raw input value -> debounced timer (300ms) -> stabilized filter query.
import { useEffect, useState } from 'react';

/** Debounces rapidly changing notification search queries by at least 300ms. */
export function useTrainerAccountNotificationsDebounce<T>(value: T, delayMs = 300): T {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [delayMs, value]);

  return debouncedValue;
}
