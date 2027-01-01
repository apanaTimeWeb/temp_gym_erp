'use client';



import { useCallback, useState } from 'react';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { useDebouncedValue } from '@/hooks/useDebouncedValue';

import { SUPERADMIN_BACKUPS_FILTER_STATUS_CODES, SUPERADMIN_BACKUPS_PAGE_SIZE, SUPERADMIN_BACKUPS_STATUS_CODES } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/constants/superadmin_system_ops_backups.constants';
import { useSuperadminSystemOpsBackupsActions } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/hooks/useSuperadminSystemOpsBackupsActions';
import { useSuperadminSystemOpsBackupsData } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/hooks/useSuperadminSystemOpsBackupsData';

import type { BackupRecord } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/types/superadmin_system_ops_backups.types';

const ALLOWED_STATUS_FILTERS: ReadonlySet<string> = new Set([
  SUPERADMIN_BACKUPS_FILTER_STATUS_CODES.ALL,
  SUPERADMIN_BACKUPS_STATUS_CODES.SUCCESS,
  SUPERADMIN_BACKUPS_STATUS_CODES.FAILED,
  SUPERADMIN_BACKUPS_STATUS_CODES.IN_PROGRESS,
]);

// DATA FLOW: API / URL state / module client state → useState → superadmin_system_ops_backups view components.
/**
 * @description Owns URL filters, debounce, modal UI state, selected backup identity, and query parameter construction for the Backups page.
 * @dependencies Delegates server data and backup mutations to module-owned hooks; uses next/navigation for atomic multi-param URL updates.
 * @edge-case Page resets to the first page atomically whenever search or a filter changes so params never overwrite each other.
 */
export function useSuperadminSystemOpsBackupsMainViewModel() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const getParam = (key: string, fallback: string) => searchParams.get(key) ?? fallback;
  const setParams = useCallback((updates: Record<string, string | null | undefined>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value == null || value === '') next.delete(key);
      else next.set(key, value);
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [pathname, router, searchParams]);
  const search = getParam('search', '');
  const rawStatusFilter = getParam('statusFilter', SUPERADMIN_BACKUPS_FILTER_STATUS_CODES.ALL);
  const statusFilter = ALLOWED_STATUS_FILTERS.has(rawStatusFilter)
    ? rawStatusFilter
    : SUPERADMIN_BACKUPS_FILTER_STATUS_CODES.ALL;
  const requestedPage = Number(getParam('page', '1'));
  const currentPage = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const debouncedSearch = useDebouncedValue(search, 300);
  const [triggerModalOpen, setTriggerModalOpen] = useState(false);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [restoreModalOpen, setRestoreModalOpen] = useState(false);
  const [selectedBackup, setSelectedBackup] = useState<BackupRecord | null>(null);
  const [restoreConfirmText, setRestoreConfirmText] = useState('');
  const itemsPerPage = SUPERADMIN_BACKUPS_PAGE_SIZE;
  const setSearch = (value: string) => setParams({ search: value, page: '1' });
  const setStatusFilter = (value: string) => setParams({ statusFilter: value, page: '1' });
  const setCurrentPage = (value: number) => setParams({ page: String(value) });
  const queryParams: Record<string, string> = { page: String(currentPage), limit: String(itemsPerPage), ...(debouncedSearch ? { search: debouncedSearch } : {}), ...(statusFilter !== SUPERADMIN_BACKUPS_FILTER_STATUS_CODES.ALL ? { status: statusFilter } : {}), };
  const query = useSuperadminSystemOpsBackupsData(queryParams);
  const actions = useSuperadminSystemOpsBackupsActions();
  const handleRestoreClick = (backup: BackupRecord) => { setSelectedBackup(backup); setRestoreModalOpen(true); };

  return {
    search, statusFilter, currentPage, setSearch, setStatusFilter, setCurrentPage,
    ...query, downloadBackup: actions.downloadBackup, isTriggering: actions.isTriggering,
    triggerModalOpen, scheduleModalOpen, restoreModalOpen, selectedBackup, restoreConfirmText,
    setRestoreConfirmText, handleRestoreClick,
    openTriggerModal: () => setTriggerModalOpen(true), closeTriggerModal: () => setTriggerModalOpen(false),
    openScheduleModal: () => setScheduleModalOpen(true), closeScheduleModal: () => setScheduleModalOpen(false),
    closeRestoreModal: () => {
      if (selectedBackup) actions.clearRestoreIntent(selectedBackup.id);
      setRestoreConfirmText('');
      setRestoreModalOpen(false);
      setSelectedBackup(null);
    },
  };
}

