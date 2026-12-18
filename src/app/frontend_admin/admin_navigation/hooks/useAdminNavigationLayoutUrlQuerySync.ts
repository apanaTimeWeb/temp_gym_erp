"use client";
// RESPONSIBILITY: Synchronizes shareable Admin list UI state with Next.js URL query parameters.
// DATA FLOW: Next.js route/lifecycle or owning module entry → feature-local components/hooks/contracts → host integration boundary (admin_navigation/hooks/useAdminNavigationLayoutUrlQuerySync.ts)

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';
import type { AdminUrlQueryBinding } from '@/app/frontend_admin/admin_navigation/types/AdminNavigationLayoutTypes';

/** Synchronizes module-owned filter/page state with the current search query while preserving latest setters. */
export function useAdminNavigationLayoutUrlQuerySync(bindings: readonly AdminUrlQueryBinding[]) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isHydratedRef = useRef(false);
  const latestBindingsRef = useRef(bindings);
  const deps = JSON.stringify(bindings.map(({ key, value, defaultValue }) => ({ key, value, defaultValue })));

  useEffect(() => {
    latestBindingsRef.current = bindings;
  });

  useEffect(() => {
    latestBindingsRef.current.forEach(({ key, value, setValue }) => {
      if (!setValue) return;
      const raw = searchParams.get(key);
      if (raw !== null && raw !== String(value)) setValue(raw);
    });
  }, [searchParams, deps]);

  useEffect(() => {
    if (!isHydratedRef.current) {
      isHydratedRef.current = true;
      return;
    }
    const next = new URLSearchParams(searchParams.toString());
    latestBindingsRef.current.forEach(({ key, value, defaultValue }) => {
      const normalized = value === null || value === undefined ? '' : String(value);
      const normalizedDefault = defaultValue === null || defaultValue === undefined ? '' : String(defaultValue);
      if (!normalized || normalized === normalizedDefault) next.delete(key);
      else next.set(key, normalized);
    });
    const query = next.toString();
    const current = searchParams.toString();
    if (query !== current) router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [deps, pathname, router, searchParams]);
}
