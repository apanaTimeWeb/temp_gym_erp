"use client";
// RESPONSIBILITY: Synchronizes shareable Admin list UI state with Next.js URL query parameters.
// DATA FLOW: component event → feature hook → API client/query cache or UI state → component state and feedback (admin_hr/hr_performance_analytics/hooks/useAdminHrPerformanceAnalyticsUrlQuerySync.ts)

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';
import type { AdminHrPerformanceUrlQueryBinding } from '@/app/frontend_admin/admin_hr/hr_performance_analytics/types/AdminHrPerformanceAnalyticsUrlQueryTypes';

/** Synchronizes module-owned filter/page state with the current search query while preserving latest setters. */
export function useAdminHrPerformanceUrlQuerySync(bindings: readonly AdminHrPerformanceUrlQueryBinding[]) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isHydratedRef = useRef(false);
  const latestBindingsRef = useRef(bindings);
  const serializedBindings = JSON.stringify(bindings.map(({ key, value, defaultValue }) => ({ key, value, defaultValue })));

  // EFFECT: Keeps the latest callback refs outside render so React Compiler rules stay satisfied.
  useEffect(() => {
    latestBindingsRef.current = bindings;
  }, [bindings]);

  // EFFECT: Hydrates initial filter state from URL query params without setState-in-effect cascade flags.
  useEffect(() => {
    const parsed = JSON.parse(serializedBindings) as Array<{ key: string; value: unknown; defaultValue?: unknown }>;
    parsed.forEach(({ key, value }) => {
      const setValue = latestBindingsRef.current.find((binding) => binding.key === key)?.setValue;
      if (!setValue) return;
      const raw = searchParams.get(key);
      if (raw !== null && raw !== String(value)) setValue(raw);
    });
    isHydratedRef.current = true;
  }, [searchParams, serializedBindings]);

  // EFFECT: Writes changed filter state back to Next.js URL search params after initial hydration.
  useEffect(() => {
    if (!isHydratedRef.current) return;
    const next = new URLSearchParams(searchParams.toString());
    const parsed = JSON.parse(serializedBindings) as Array<{ key: string; value: unknown; defaultValue?: unknown }>;
    parsed.forEach(({ key, value, defaultValue }) => {
      const normalized = value === null || value === undefined ? '' : String(value);
      const normalizedDefault = defaultValue === null || defaultValue === undefined ? '' : String(defaultValue);
      if (!normalized || normalized === normalizedDefault) next.delete(key);
      else next.set(key, normalized);
    });
    const query = next.toString();
    const current = searchParams.toString();
    if (query !== current) router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [pathname, router, searchParams, serializedBindings]);
}
