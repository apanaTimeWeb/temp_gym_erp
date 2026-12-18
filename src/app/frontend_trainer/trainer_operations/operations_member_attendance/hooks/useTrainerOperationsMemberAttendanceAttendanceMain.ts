"use client";
// RESPONSIBILITY: Owns Attendance route data orchestration, mutation handlers, loading refresh state, and module-scoped modal state for TrainerAttendanceMain.
// DATA FLOW: page.tsx → useTrainerAttendanceMain → Query/mutation hooks + store + feedback → TrainerAttendanceMain view.
import { useState } from 'react';
import { useTranslations } from 'next-intl';

import { useTrainerAttendanceFilters } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/hooks/useTrainerOperationsMemberAttendanceAttendanceFilters';
import { useTrainerAttendanceMutations } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/hooks/useTrainerOperationsMemberAttendanceAttendanceMutations';
import { useTrainerAttendanceMyHistoryQuery, useTrainerAttendanceRecordsQuery, useTrainerAttendanceStatsQuery, useTrainerAttendanceMembersQuery } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/hooks/useTrainerOperationsMemberAttendanceAttendanceQuery';
import { useTrainerAttendanceStore } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/state/useTrainerOperationsMemberAttendanceAttendanceStore';
import { useTrainerInfrastructureFeedback } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/hooks/TrainerOperationsMemberAttendanceuseTrainerInfrastructureFeedback';
import { useTrainerInfrastructureIdempotencyKey } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/hooks/TrainerOperationsMemberAttendanceuseTrainerInfrastructureIdempotencyKey';
import type { TrainerAttendanceCreateDto, TrainerAttendanceMemberBasic } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/types/TrainerOperationsMemberAttendanceAttendanceTypes';

/** Coordinates Attendance queries, mutations, UI modal state, and refresh feedback for the Trainer Attendance route. */
export function useTrainerAttendanceMain({ forcedTab }: { forcedTab?: 'MEMBERS' | 'MY_ATTENDANCE' } = {}) {
  const t = useTranslations('TRAINER_ATTENDANCE');
  const filters = useTrainerAttendanceFilters();
  const { search, filterDate, currentPage, sortBy, sortDirection } = filters;
  const tab = forcedTab ?? filters.tab;
  const recordsQuery = useTrainerAttendanceRecordsQuery({ tab, search, filterDate, currentPage, sortBy, sortDirection });
  const myAttendanceHistoryQuery = useTrainerAttendanceMyHistoryQuery(tab === 'MY_ATTENDANCE');
  const statsQuery = useTrainerAttendanceStatsQuery(filterDate);
  const stats = statsQuery.data;
  const membersQuery = useTrainerAttendanceMembersQuery();
  const members = membersQuery.data ?? [];
  const { markAttendance, markAttendancePending, checkOutRecord, selfCheckIn, selfCheckInPending, selfCheckOut, selfCheckOutPending } = useTrainerAttendanceMutations();
  const { openModal, closeModal, viewMode, showModal, setViewMode } = useTrainerAttendanceStore();
  const { showSuccess, showError } = useTrainerInfrastructureFeedback();
  const mutationKeys = useTrainerInfrastructureIdempotencyKey();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');

  const openModalForMember = (memberId: string) => {
    setSelectedMemberId(memberId);
    openModal();
  };

  const handleCloseModal = () => {
    setSelectedMemberId('');
    closeModal();
  };

  const handleMarkAttendance = async (data: TrainerAttendanceCreateDto) => {
    const actionId = `record-${data.memberId ?? data.staffId ?? data.date}`;
    const key = mutationKeys.begin(actionId);
    try {
      const response = await markAttendance({ dto: data, idempotencyKey: key });
      mutationKeys.clear(actionId);
      handleCloseModal();
      showSuccess(response.message, `attendance-record-${data.memberId ?? data.staffId ?? data.date}`);
    } catch (error) {
      showError(error, `attendance-record-${data.memberId ?? data.staffId ?? data.date}`);
    }
  };

  const handleQuickMark = async (member: TrainerAttendanceMemberBasic) => {
    const now = new Date();
    const dateStr = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    await handleMarkAttendance({
      type: 'MEMBER',
      memberId: String(member.id),
      date: dateStr,
      checkIn: timeStr,
      notes: t('TEXT_MA_QUICK_CHECKIN_NOTE'),
    });
  };

  const handleCheckOutRecord = async (recordId: string) => {
    const actionId = `checkout-${recordId}`;
    const key = mutationKeys.begin(actionId);
    try {
      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const response = await checkOutRecord({ recordId, checkOutTime: timeStr, idempotencyKey: key });
      mutationKeys.clear(actionId);
      showSuccess(response.message || t('TEXT_MA_CHECKOUT_SUCCESS'), `checkout-${recordId}`);
    } catch (error) {
      showError(error, `checkout-${recordId}`);
    }
  };

  const handleSelfCheckIn = async () => {
    const actionId = 'self-check-in';
    const key = mutationKeys.begin(actionId);
    try {
      const response = await selfCheckIn({ idempotencyKey: key });
      mutationKeys.clear(actionId);
      showSuccess(response.message, 'attendance-self-check-in');
    } catch (error) {
      showError(error, 'attendance-self-check-in');
    }
  };

  const handleSelfCheckOut = async () => {
    const actionId = 'self-check-out';
    const key = mutationKeys.begin(actionId);
    try {
      const response = await selfCheckOut({ idempotencyKey: key });
      mutationKeys.clear(actionId);
      showSuccess(response.message, 'attendance-self-check-out');
    } catch (error) {
      showError(error, 'attendance-self-check-out');
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([recordsQuery.refetch(), statsQuery.refetch(), ...(tab === 'MY_ATTENDANCE' ? [myAttendanceHistoryQuery.refetch()] : [])]);
    } finally {
      setIsRefreshing(false);
    }
  };

  return {
    filters, tab, search, filterDate, currentPage, sortBy, sortDirection,
    recordsQuery, myAttendanceHistoryQuery, myAttendanceRecords: myAttendanceHistoryQuery.data ?? [],
    stats, statsQuery, members, membersQuery,
    markAttendancePending, selfCheckInPending, selfCheckOutPending,
    openModal, closeModal: handleCloseModal, selectedMemberId, setSelectedMemberId, openModalForMember,
    handleQuickMark, handleCheckOutRecord, viewMode, setViewMode, showModal,
    handleMarkAttendance, handleSelfCheckIn, handleSelfCheckOut, handleRefresh, isRefreshing,
    records: recordsQuery.data?.records ?? [], totalRecords: recordsQuery.data?.total ?? 0,
  };
}
