"use client";
// RESPONSIBILITY: Coordinates live server queries, filters, pagination, and confirmation state for staff & manager attendance.
// DATA FLOW: filter state & debounced search → TanStack Query / staff mutation hook → Staff table & RHF modal.

import { useQuery } from '@tanstack/react-query';
import { StatusCodes } from 'http-status-codes';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useState } from 'react';
import { AdminAttendanceApi } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/api/admin_attendance_dashboard_api';
import { STAFF_ATTENDANCE_ITEMS_PER_PAGE } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/constants/AdminAttendanceDashboardConstants';
import { ADMIN_ATTENDANCE_QUERY_KEYS } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/constants/AdminAttendanceDashboardQueryKeys';
import { useAdminAttendanceBranchReference } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/hooks/useAdminAttendanceDashboardBranchReference';
import { useAdminAttendanceDebounce } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/hooks/useAdminAttendanceDashboardDebounce';
import { useAdminAttendanceDashboardStaffMutation } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/hooks/useAdminAttendanceDashboardStaffMutation';
import type {
  CreateStaffAttendanceDto,
  StaffAttendanceQueryParams,
  StaffAttendanceRecord,
  StaffAttendanceRoleFilter,
  StaffAttendanceStatusFilter,
} from '@/app/frontend_admin/admin_attendance/attendance_dashboard/types/AdminAttendanceStaffManagerTypes';
import { AdminAttendanceDashboardApiResponseError } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/utils/AdminAttendanceDashboardApiResponse';
import { usePermissions } from '@/lib/usePermissions';

function resolveStaffQueryError(error: unknown, fallback: string): string {
  if (!error) return '';
  if (
    error instanceof AdminAttendanceDashboardApiResponseError &&
    error.statusCode >= StatusCodes.BAD_REQUEST &&
    error.statusCode < StatusCodes.INTERNAL_SERVER_ERROR
  ) {
    return error.message;
  }
  return fallback;
}

interface PendingAdjustmentConfirmation {
  editingId: string;
  dto: CreateStaffAttendanceDto;
}

/** @description Manages live server queries, pagination, filters, confirmation, and mutations for staff attendance. */
export function useAdminAttendanceDashboardStaffManager() {
  const t = useTranslations();
  const { user } = usePermissions();

  const [search, setSearchState] = useState('');
  const [roleFilter, setRoleFilterState] = useState<StaffAttendanceRoleFilter>('all');
  const [branchFilter, setBranchFilterState] = useState<string>('all');
  const [statusFilter, setStatusFilterState] = useState<StaffAttendanceStatusFilter>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<StaffAttendanceRecord | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingAdjustmentConfirmation | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const debouncedSearch = useAdminAttendanceDebounce(search, 300);
  const tenantScope = useMemo(
    () => ({ tenantId: user?.tenantId, branchId: branchFilter !== 'all' ? branchFilter : null, userId: user?.id }),
    [user?.tenantId, branchFilter, user?.id],
  );
  const queryParams: StaffAttendanceQueryParams = {
    page: currentPage,
    limit: STAFF_ATTENDANCE_ITEMS_PER_PAGE,
    search: debouncedSearch.trim() || undefined,
    role: roleFilter === 'all' ? undefined : roleFilter,
    branchName: branchFilter === 'all' ? undefined : branchFilter,
    status: statusFilter === 'all' ? undefined : statusFilter,
  };

  const activeScopeKey = ADMIN_ATTENDANCE_QUERY_KEYS.scopedAll(tenantScope);
  const staffQuery = useQuery({
    queryKey: ADMIN_ATTENDANCE_QUERY_KEYS.staffList(queryParams, tenantScope),
    queryFn: () => AdminAttendanceApi.fetchStaffAttendanceRecords(queryParams),
    placeholderData: (previousData, previousQuery) => {
      const prevKey = previousQuery?.queryKey;
      if (!Array.isArray(prevKey)) return undefined;
      return activeScopeKey.every((segment, index) => prevKey[index] === segment) ? previousData : undefined;
    },
  });
  const staffOptionsQuery = useQuery({ queryKey: ADMIN_ATTENDANCE_QUERY_KEYS.staffOptions(tenantScope), queryFn: () => AdminAttendanceApi.fetchStaffAttendanceOptions(), staleTime: 300_000 });
  const branchesQuery = useAdminAttendanceBranchReference();

  const { isPending: isSubmitting, submitWithIdempotency, resetIdempotencyIntent } = useAdminAttendanceDashboardStaffMutation({
    tenantScope,
    onSuccessBanner: setFeedbackBanner,
    onCloseAfterSuccess: () => { setPendingConfirm(null); setServerError(null); setIsModalOpen(false); setEditingRecord(null); },
    onServerError: (message) => { setPendingConfirm(null); setServerError(message); },
  });

  const handleOpenNewModal = useCallback(() => { resetIdempotencyIntent(); setServerError(null); setEditingRecord(null); setIsModalOpen(true); }, [resetIdempotencyIntent]);
  const handleOpenEditModal = useCallback((record: StaffAttendanceRecord) => { resetIdempotencyIntent(); setServerError(null); setEditingRecord(record); setIsModalOpen(true); }, [resetIdempotencyIntent]);
  const handleCloseModal = useCallback(() => { if (!isSubmitting) { resetIdempotencyIntent(); setPendingConfirm(null); setServerError(null); setIsModalOpen(false); setEditingRecord(null); } }, [isSubmitting, resetIdempotencyIntent]);

  const handleFormSubmit = useCallback(async (dto: CreateStaffAttendanceDto, editingId?: string) => {
    setServerError(null);
    if (editingId) { setPendingConfirm({ editingId, dto }); return; }
    await submitWithIdempotency(dto);
  }, [submitWithIdempotency]);

  const handleConfirmAdjustment = useCallback(async () => { if (pendingConfirm) await submitWithIdempotency(pendingConfirm.dto, pendingConfirm.editingId); }, [pendingConfirm, submitWithIdempotency]);
  const handleCancelAdjustment = useCallback(() => { if (!isSubmitting) { resetIdempotencyIntent(); setPendingConfirm(null); } }, [isSubmitting, resetIdempotencyIntent]);

  const records = staffQuery.data?.data?.items ?? [];
  const counts = staffQuery.data?.data?.counts ?? { total: 0, present: 0, late: 0, onLeave: 0 };
  const totalItems = staffQuery.data?.meta?.total ?? counts.total;
  const totalPages = Math.max(1, Math.ceil(totalItems / STAFF_ATTENDANCE_ITEMS_PER_PAGE));

  return {
    records, counts, totalItems, totalPages, currentPage, setCurrentPage,
    status: staffQuery.status, errorMessage: resolveStaffQueryError(staffQuery.error, t('attendance.staff.errors.loadFailed')), refetchStaff: staffQuery.refetch,
    staffOptions: staffOptionsQuery.data?.data ?? [], staffOptionsPending: staffOptionsQuery.isPending,
    staffOptionsError: staffOptionsQuery.isError, retryStaffOptions: staffOptionsQuery.refetch,
    branchNames: (branchesQuery.data ?? []).map((b) => b.name),
    branchPending: branchesQuery.isPending, branchError: branchesQuery.isError, retryBranches: branchesQuery.refetch,
    search, setSearch: (val: string) => { setSearchState(val); setCurrentPage(1); },
    roleFilter, setRoleFilter: (val: StaffAttendanceRoleFilter) => { setRoleFilterState(val); setCurrentPage(1); },
    branchFilter, setBranchFilter: (val: string) => { setBranchFilterState(val); setCurrentPage(1); },
    statusFilter, setStatusFilter: (val: StaffAttendanceStatusFilter) => { setStatusFilterState(val); setCurrentPage(1); },
    isModalOpen, editingRecord, isSubmitting, serverError, feedbackBanner, dismissFeedbackBanner: () => setFeedbackBanner(null),
    pendingConfirm, handleOpenNewModal, handleOpenEditModal, handleCloseModal, handleFormSubmit, handleConfirmAdjustment, handleCancelAdjustment,
  };
}
