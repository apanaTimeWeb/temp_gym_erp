"use client";
// RESPONSIBILITY: Owns UI-only branch filter, date-range, selection, drawer-view, and modal visibility state.
// DATA FLOW: feature UI controls → useAdminBranchesStore → owning hooks/modals (no server data cached here).

import { create } from 'zustand';
import type { AdminBranchesStore } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/types/AdminGymsBranchesDirectoryStoreTypes';

/**
 * Zustand store managing transient client-only UI state for `admin_gyms/gyms_branches_directory`.
 */
export const useAdminBranchesStore = create<AdminBranchesStore>((set) => ({
  search: '',
  setSearch: (value) => set({ search: value }),
  statusFilter: 'all',
  setStatusFilter: (value) => set({ statusFilter: value }),
  timeRange: 'monthly',
  setTimeRange: (range) => set({ timeRange: range }),
  startDate: '',
  setStartDate: (date) => set({ startDate: date }),
  endDate: '',
  setEndDate: (date) => set({ endDate: date }),
  selectedBranchId: null,
  setSelectedBranchId: (id) => set({ selectedBranchId: id }),
  detailView: null,
  setDetailView: (view) => set({ detailView: view }),
  formModalMode: null,
  editingBranchId: null,
  openCreateModal: () => set({ formModalMode: 'create', editingBranchId: null }),
  openEditModal: (branchId) => set({ formModalMode: 'edit', editingBranchId: branchId }),
  closeFormModal: () => set({ formModalMode: null, editingBranchId: null }),
  statusTargetBranchId: null,
  openStatusModal: (branchId) => set({ statusTargetBranchId: branchId }),
  closeStatusModal: () => set({ statusTargetBranchId: null }),
}));
