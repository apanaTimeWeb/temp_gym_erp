// RESPONSIBILITY: Scoped TanStack Query v5 hooks for Member Attendance history & idempotent QR check-in.
'use client';

import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { getVerifiedSessionUser } from '@/lib/api';

import {
  createMemberAttendanceCheckIn,
  fetchMemberAttendance,
} from '@/app/frontend_member/member_attendance/attendance_history/api/member_attendance_history.api';
import { MEMBER_ATTENDANCE_HISTORY_QUERY_KEYS } from '@/app/frontend_member/member_attendance/attendance_history/api/member_attendance_history.query_keys';
import { createAttendanceIdempotencyKey } from '@/app/frontend_member/member_attendance/attendance_history/utils/member_attendance_history.utils';

import type { MemberAttendanceQueryTenantScope } from '@/app/frontend_member/member_attendance/attendance_history/types/member_attendance_history.types';

export interface AttendanceFeedback {
  readonly kind: 'success' | 'error';
  readonly text: string;
}

export function useMemberAttendanceQueries() {
  const t = useTranslations('MEMBER_ATTENDANCE_HISTORY');
  const queryClient = useQueryClient();
  const [session, setSession] = useState<{ scope: MemberAttendanceQueryTenantScope; resolved: boolean }>({
    scope: {},
    resolved: false,
  });
  const [feedback, setFeedback] = useState<AttendanceFeedback | null>(null);
  const checkInKeyRef = useRef<string | null>(null);

  // USEEFFECT AUDIT: Resolve verified session once on mount so query cache is always scoped.
  useEffect(() => {
    const controller = new AbortController();
    void getVerifiedSessionUser(controller.signal).then((user) => {
      if (controller.signal.aborted) return;
      setSession({
        scope: user ? { tenantId: user.tenantId, branchId: user.branchId, userId: user.id } : {},
        resolved: true,
      });
    });
    return () => controller.abort();
  }, []);

  const listQuery = useQuery({
    queryKey: MEMBER_ATTENDANCE_HISTORY_QUERY_KEYS.list(session.scope),
    enabled: session.resolved,
    queryFn: async () => {
      const res = await fetchMemberAttendance();
      if (!res.success) {
        throw new Error(res.errorCode === 'NETWORK_ERROR' ? 'NETWORK' : 'LOAD_FAILED');
      }
      return res.data;
    },
    staleTime: 30_000,
    gcTime: 5 * 60_000,
  });

  const checkInMutation = useMutation({
    mutationFn: async () => {
      if (!checkInKeyRef.current) {
        checkInKeyRef.current = createAttendanceIdempotencyKey();
      }
      const res = await createMemberAttendanceCheckIn(checkInKeyRef.current);
      if (!res.success) {
        throw new Error(res.errorCode === 'NETWORK_ERROR' ? 'NETWORK' : 'CHECKIN_FAILED');
      }
      return res.data;
    },
    onSuccess: async (data) => {
      checkInKeyRef.current = null;
      setFeedback({
        kind: 'success',
        text: data.alreadyCheckedIn ? t('CHECKIN_ALREADY') : t('CHECKIN_SUCCESS'),
      });
      await queryClient.invalidateQueries({
        queryKey: MEMBER_ATTENDANCE_HISTORY_QUERY_KEYS.scopedAll(session.scope),
      });
    },
    onError: (err) => {
      const code = err instanceof Error ? err.message : '';
      setFeedback({
        kind: 'error',
        text: t(code === 'NETWORK' ? 'ERRORS.NETWORK' : 'ERRORS.CHECKIN_FAILED'),
      });
    },
  });

  const errorText = listQuery.error
    ? t(
        listQuery.error instanceof Error && listQuery.error.message === 'NETWORK'
          ? 'ERRORS.NETWORK'
          : 'ERRORS.LOAD_FAILED',
      )
    : '';

  return {
    items: listQuery.data ?? [],
    isLoading: !session.resolved || listQuery.isPending,
    errorText,
    retryLoad: () => void listQuery.refetch(),
    feedback,
    isCheckingIn: checkInMutation.isPending,
    triggerCheckIn: () => {
      if (checkInMutation.isPending) return;
      setFeedback(null);
      checkInMutation.mutate();
    },
  };
}
