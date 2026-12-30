'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';

import {
  SUPERADMIN_AUDIT_ACTOR_OPTIONS,
  SUPERADMIN_AUDIT_FILTER_ALL,
  SUPERADMIN_AUDIT_PAGE_SIZE,
  SUPERADMIN_AUDIT_SEVERITY_OPTIONS,
} from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/constants/superadmin_audit_compliance_global_audit_overview.constants';
import { useSuperadminAuditComplianceGlobalAuditOverviewData } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/hooks/useSuperadminAuditComplianceGlobalAuditOverviewData';
import { useSuperadminAuditComplianceGlobalAuditOverviewExportMutation } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/hooks/useSuperadminAuditComplianceGlobalAuditOverviewExportMutation';

import type {
  AuditActorFilter,
  AuditSeverityFilter,
} from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/types/superadmin_audit_compliance_global_audit_overview_filter.types';

function normalizeOption<T extends string>(value: string, allowed: readonly T[], fallback: T): T {
  return (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

function normalizePage(value: string): number {
  if (!/^\d+$/.test(value)) return 1;
  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
}

/**
 * Coordinates atomic URL-backed search (debounced 300ms), severity/actor filters, pagination, and export mutation.
 */
export function useSuperadminAuditComplianceGlobalAuditOverviewMain() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const t = useTranslations('superadmin_audit_compliance_global_audit');
  const debounceTimerRef = useRef<number | null>(null);

  const getParam = (key: string, fallback: string) => searchParams.get(key) ?? fallback;
  const setParams = useCallback(
    (updates: Record<string, string | null | undefined>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value === undefined || value === '') {
          next.delete(key);
        } else {
          next.set(key, value);
        }
      }
      const query = next.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const committedSearch = getParam('search', '').slice(0, 200);
  const [draftState, setDraftState] = useState({
    syncedUrl: committedSearch,
    value: committedSearch,
  });
  const search = draftState.syncedUrl === committedSearch ? draftState.value : committedSearch;

  // EFFECT INTENT: Debounce committed URL search query updates by 300ms and reset pagination to page 1 atomically.
  useEffect(() => {
    if (search === committedSearch) return;
    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      const trimmed = search.trim().slice(0, 200);
      setParams({ search: trimmed || null, page: '1' });
    }, 300);
    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, [search, committedSearch, setParams]);

  const severityFilter = normalizeOption(
    getParam('severityFilter', SUPERADMIN_AUDIT_FILTER_ALL),
    SUPERADMIN_AUDIT_SEVERITY_OPTIONS,
    SUPERADMIN_AUDIT_FILTER_ALL,
  ) as AuditSeverityFilter;
  const actorTypeFilter = normalizeOption(
    getParam('actorTypeFilter', SUPERADMIN_AUDIT_FILTER_ALL),
    SUPERADMIN_AUDIT_ACTOR_OPTIONS,
    SUPERADMIN_AUDIT_FILTER_ALL,
  ) as AuditActorFilter;
  const currentPage = normalizePage(getParam('page', '1'));

  const query = useSuperadminAuditComplianceGlobalAuditOverviewData(
    committedSearch,
    severityFilter,
    actorTypeFilter,
    currentPage,
    SUPERADMIN_AUDIT_PAGE_SIZE,
  );
  const exportMutation = useSuperadminAuditComplianceGlobalAuditOverviewExportMutation();

  const setSearch = (value: string) =>
    setDraftState({ syncedUrl: committedSearch, value: value.slice(0, 200) });

  const setSeverityFilter = (value: AuditSeverityFilter) => {
    const normalized = normalizeOption(value, SUPERADMIN_AUDIT_SEVERITY_OPTIONS, SUPERADMIN_AUDIT_FILTER_ALL);
    setParams({
      severityFilter: normalized === SUPERADMIN_AUDIT_FILTER_ALL ? null : normalized,
      page: '1',
    });
  };

  const setActorTypeFilter = (value: AuditActorFilter) => {
    const normalized = normalizeOption(value, SUPERADMIN_AUDIT_ACTOR_OPTIONS, SUPERADMIN_AUDIT_FILTER_ALL);
    setParams({
      actorTypeFilter: normalized === SUPERADMIN_AUDIT_FILTER_ALL ? null : normalized,
      page: '1',
    });
  };

  const resetFilters = () => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    setDraftState({ syncedUrl: '', value: '' });
    setParams({ search: null, severityFilter: null, actorTypeFilter: null, page: '1' });
  };

  const setCurrentPage = (value: number) =>
    setParams({ page: String(Number.isSafeInteger(value) && value > 0 ? value : 1) });

  return {
    search,
    severityFilter,
    actorTypeFilter,
    currentPage,
    severityOptions: SUPERADMIN_AUDIT_SEVERITY_OPTIONS.map((value) => ({
      value,
      label: value === SUPERADMIN_AUDIT_FILTER_ALL ? t('ui.all_severities') : t(`ui.severity_${value.toLowerCase()}`),
    })),
    actorTypeOptions: SUPERADMIN_AUDIT_ACTOR_OPTIONS.map((value) => ({
      value,
      label: value === SUPERADMIN_AUDIT_FILTER_ALL ? t('ui.all_actors') : t(`ui.actor_type_${value.toLowerCase()}`),
    })),
    setSearch,
    setSeverityFilter,
    setActorTypeFilter,
    resetFilters,
    setCurrentPage,
    logs: query.logs,
    total: query.total,
    totalPages: query.totalPages,
    isPending: query.isPending,
    isFetching: query.isFetching,
    queryError: query.error,
    refetch: query.refetch,
    requestExport: exportMutation.requestExport,
    isExporting: exportMutation.isRequesting,
    exportError: exportMutation.error,
    resetExportError: exportMutation.reset,
  };
}
