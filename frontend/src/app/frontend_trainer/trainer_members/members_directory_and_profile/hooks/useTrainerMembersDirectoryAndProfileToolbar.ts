"use client";
import { useState, useEffect, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { TrainerMembersApi } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/api/TrainerMembersDirectoryAndProfileApi';
import { TRAINER_MEMBERS_QUERY_KEYS } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/config/TrainerMembersDirectoryAndProfileQueryKeys';
import { useTrainerMembersFilters } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/hooks/useTrainerMembersDirectoryAndProfileFilters';

// DATA FLOW: Toolbar input/URL state -> local toolbar behavior -> parent Members list/filter/export callbacks.

const TRAINER_MEMBERS_EXPORT_PAGE = '1';
const TRAINER_MEMBERS_EXPORT_LIMIT = '100';

/**
 * Manages TrainerMembersToolbar state, debounced search, refresh invalidation, and CSV export through TrainerMembersApi.
 */
export function useTrainerMembersToolbar() {
  const { search, setSearch, statusFilter, setStatusFilter, progressStatusFilter, setProgressStatusFilter } = useTrainerMembersFilters();
  const queryClient = useQueryClient();
  const [localSearch, setLocalSearch] = useState(search);
  const [prevSearch, setPrevSearch] = useState(search);
  const [exportingCsv, setExportingCsv] = useState(false);

  if (prevSearch !== search) {
    setPrevSearch(search);
    setLocalSearch(search);
  }

  // Effect contract: debounce the member search input before updating URL/query state.
  useEffect(() => {
    const handler = setTimeout(() => {
      if (localSearch !== search) {
        setSearch(localSearch);
      }
    }, 300);
    return () => clearTimeout(handler);
  }, [localSearch, search, setSearch]);

  const handleRefresh = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: TRAINER_MEMBERS_QUERY_KEYS.lists() });
  }, [queryClient]);

  const handleExportCsv = useCallback(async () => {
    setExportingCsv(true);
    try {
      const params: Record<string, string> = {
        page: TRAINER_MEMBERS_EXPORT_PAGE,
        limit: TRAINER_MEMBERS_EXPORT_LIMIT,
      };
      if (localSearch.trim()) params.search = localSearch.trim();
      if (statusFilter !== 'All') params.status = statusFilter;
      if (progressStatusFilter !== 'All') params.progressStatus = progressStatusFilter;
      const res = await TrainerMembersApi.fetchMembers(params);
      const list = res.success && res.data?.members ? res.data.members : [];
      const header = ['ID', 'Name', 'Email', 'Phone', 'Fitness Goal', 'Status', 'Expiry Date', 'Progress Status', 'PT Client'];
      const rows = [
        header.join(','),
        ...list.map((m) =>
          [
            m.id,
            `"${String(m.name ?? '').replace(/"/g, '""')}"`,
            `"${String(m.email ?? '').replace(/"/g, '""')}"`,
            `"${String(m.phone ?? '').replace(/"/g, '""')}"`,
            `"${String(m.fitnessGoal ?? '').replace(/"/g, '""')}"`,
            m.status,
            m.expiryDate ?? '',
            m.progressStatus ?? '',
            m.isPT ? 'Yes' : 'No',
          ].join(',')
        ),
      ];
      const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'trainees_roster.csv';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } finally {
      setExportingCsv(false);
    }
  }, [localSearch, progressStatusFilter, statusFilter]);

  return {
    localSearch,
    setLocalSearch,
    statusFilter,
    setStatusFilter,
    progressStatusFilter,
    setProgressStatusFilter,
    handleRefresh,
    exportingCsv,
    handleExportCsv,
  };
}
