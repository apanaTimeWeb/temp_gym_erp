// DATA FLOW: UI input value → useManagerInfrastructureDebouncedValueCommit → supplied feature commit callback.
'use client';

import { useEffect } from 'react';

import { useManagerInfrastructureDebounce } from '@/app/frontend_manager/manager_sales_billing/sales_overview/hooks/useManagerSalesOverviewLocalDebounce';

/**
 * @description Commits a debounced value to an external setter without exposing React effect lifecycle logic to UI components.
 * @dependencies Uses the zero-business Manager debounce infrastructure hook and the supplied callback.
 * @edge-case Skips commits when the debounced value is already equal to the committed value.
 */
export function useManagerInfrastructureDebouncedValueCommit<T>(value: T, committedValue: T, onCommit: (nextValue: T) => void, delay = 300): void {
  const debouncedValue = useManagerInfrastructureDebounce(value, delay);
  // EFFECT: Commit only when the debounced value matches the current input and differs from committed state so external resets are never overwritten by stale debounce ticks.
  useEffect(() => {
    if (debouncedValue === value && debouncedValue !== committedValue) onCommit(debouncedValue);
  }, [committedValue, debouncedValue, onCommit, value]);
}
