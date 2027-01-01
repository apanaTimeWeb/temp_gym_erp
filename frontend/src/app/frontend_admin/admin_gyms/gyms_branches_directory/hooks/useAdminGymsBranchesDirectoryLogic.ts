"use client";
// RESPONSIBILITY: Coordinates Admin Branches server state, shareable UI filters, detail selection, modal targets, and error/loading states.
// DATA FLOW: UI state → TanStack Query → Branch list/detail data → filtered cards, drawer, and create/edit/status modals.

import { useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import { AdminBranchesApi } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/api/admin_gyms_branches_directory_api';
import { ADMIN_BRANCHES_QUERY_KEYS, isSameBranchesTenantScope } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/constants/AdminGymsBranchesDirectoryQueryKeys';
import { useAdminBranchesQueries } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/hooks/useAdminGymsBranchesDirectoryQueries';
import { useAdminBranchesStore } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/state/useAdminGymsBranchesDirectoryStore';
import type { Branch } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/types/AdminGymsBranchesDirectoryTypes';
import type { DetailView } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/types/AdminGymsBranchesDirectoryUiTypes';

export function useAdminBranchesLogic() {
  const { user } = usePermissions();
  const store = useAdminBranchesStore();
  const searchParams = useSearchParams();
  const urlSearch = searchParams.get('search') || '';
  const urlStatus = searchParams.get('status') || '';
  const lastUrlSyncRef = useRef<string | null>(null);

  // Synchronizes shareable URL search/status query parameters into local store once per URL change.
  useEffect(() => {
    const syncKey = `${urlSearch}::${urlStatus}`;
    if (lastUrlSyncRef.current === syncKey) return;
    lastUrlSyncRef.current = syncKey;
    if (urlSearch) store.setSearch(urlSearch);
    if (urlStatus === 'active' || urlStatus === 'inactive' || urlStatus === 'all') {
      store.setStatusFilter(urlStatus);
    }
  }, [urlSearch, urlStatus, store]);

  const tenantScope = useMemo(
    () => ({ tenantId: user?.tenantId, branchId: store.selectedBranchId ?? undefined, role: user?.role, userId: user?.id }),
    [user?.tenantId, store.selectedBranchId, user?.role, user?.id],
  );

  const listQuery = useAdminBranchesQueries({ timeRange: store.timeRange, startDate: store.startDate, endDate: store.endDate });
  const branches = useMemo(() => listQuery.data?.data ?? [], [listQuery.data?.data]);

  const filteredBranches = useMemo(() => {
    const normalizedSearch = store.search.trim().toLowerCase();
    return branches.filter((branch) => {
      const matchesSearch = !normalizedSearch || `${branch.name} ${branch.location} ${branch.branchCode ?? ''}`.toLowerCase().includes(normalizedSearch);
      const matchesStatus = store.statusFilter === 'all' || branch.status === store.statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [branches, store.search, store.statusFilter]);

  const detailQuery = useQuery({
    queryKey: ADMIN_BRANCHES_QUERY_KEYS.scopedKey(tenantScope, 'detail', store.selectedBranchId),
    queryFn: () => AdminBranchesApi.fetchBranchDetail(store.selectedBranchId ?? ''),
    enabled: Boolean(store.selectedBranchId),
    staleTime: 5 * 60 * 1000,
    placeholderData: (previousData, previousQuery) =>
      isSameBranchesTenantScope(previousQuery?.queryKey, tenantScope) ? previousData : undefined,
  });

  const editDetailQuery = useQuery({
    queryKey: ADMIN_BRANCHES_QUERY_KEYS.scopedKey(tenantScope, 'edit-detail', store.editingBranchId),
    queryFn: () => AdminBranchesApi.fetchBranchDetail(store.editingBranchId ?? ''),
    enabled: store.formModalMode === 'edit' && Boolean(store.editingBranchId),
    staleTime: 60 * 1000,
  });

  const selectedBranch: Branch | null = store.selectedBranchId
    ? detailQuery.data?.data ?? (detailQuery.status === 'pending' ? branches.find((b) => b.id === store.selectedBranchId) ?? null : null)
    : null;

  const editingBranch: Branch | null = store.formModalMode === 'edit' && store.editingBranchId
    ? editDetailQuery.data?.data ?? branches.find((b) => b.id === store.editingBranchId) ?? null
    : null;

  const statusTargetBranch: Branch | null = store.statusTargetBranchId
    ? branches.find((b) => b.id === store.statusTargetBranchId) ?? null
    : null;

  const openDetail = (branch: Branch, view: DetailView) => {
    store.setSelectedBranchId(branch.id);
    store.setDetailView(view);
  };

  const closeDetail = () => {
    store.setSelectedBranchId(null);
    store.setDetailView(null);
  };

  const clearFilters = () => {
    store.setSearch('');
    store.setStatusFilter('all');
    store.setTimeRange('monthly');
    store.setStartDate('');
    store.setEndDate('');
  };

  return {
    branches: filteredBranches,
    allBranches: branches,
    isPending: listQuery.isPending,
    isError: listQuery.isError,
    retry: listQuery.refetch,
    search: store.search,
    setSearch: store.setSearch,
    statusFilter: store.statusFilter,
    setStatusFilter: store.setStatusFilter,
    timeRange: store.timeRange,
    setTimeRange: store.setTimeRange,
    startDate: store.startDate,
    setStartDate: store.setStartDate,
    endDate: store.endDate,
    setEndDate: store.setEndDate,
    selectedBranch,
    detailView: store.detailView,
    detailStatus: detailQuery.status,
    detailError: detailQuery.error,
    retryDetail: detailQuery.refetch,
    openDetail,
    closeDetail,
    clearFilters,
    formModalMode: store.formModalMode,
    editingBranch,
    isEditingDetailPending: store.formModalMode === 'edit' && editDetailQuery.isPending,
    openCreateModal: store.openCreateModal,
    openEditModal: store.openEditModal,
    closeFormModal: store.closeFormModal,
    statusTargetBranch,
    openStatusModal: store.openStatusModal,
    closeStatusModal: store.closeStatusModal,
  };
}
