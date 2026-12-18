"use client";
// RESPONSIBILITY: Zustand store for transient Admin Attendance client UI filter and column state.
// DATA FLOW: UI controls / URL query sync → useAdminAttendanceStore → hooks & table views.

import { create } from 'zustand';
import type { AdminAttendanceStoreState } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/types/AdminAttendanceDashboardStoreStateTypes';
import { normalizeAdminAttendanceDashboardUrlPage } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/utils/AdminAttendanceDashboardUrlPage';

/**
 * @description Manages transient client UI filters, active page, and visible column preferences for Admin Attendance.
 * @dependencies Consumes AdminAttendanceStoreState and URL page normalization helper.
 * @edge-case Changing search or any filter resets pagination to page 1; server records stay strictly in TanStack Query.
 */
export const useAdminAttendanceStore = create<AdminAttendanceStoreState>((set) => ({
  search: '',
  setSearch: (s) => set({ search: s, currentPage: 1 }),
  statusFilter: 'all',
  setStatusFilter: (s) => set({ statusFilter: s, currentPage: 1 }),
  branchFilter: 'all',
  setBranchFilter: (s) => set({ branchFilter: s, currentPage: 1 }),
  dateRange: 'today',
  setDateRange: (d) => set({ dateRange: d, currentPage: 1 }),
  currentPage: 1,
  setCurrentPage: (p) => set({ currentPage: normalizeAdminAttendanceDashboardUrlPage(p) }),
  visibleColumns: ['Member', 'Branch', 'Time', 'Status'],
  setVisibleColumns: (cols) => set({ visibleColumns: cols }),
}));
