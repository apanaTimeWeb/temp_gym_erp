// RESPONSIBILITY: TanStack Query v5 read/mutation hooks scoped by verified session tenant/branch/user (Rule 18).
// DATA FLOW: Component -> useMemberDashboardQueries -> member_dashboard_overview.api.ts -> apiFetch<T>.
'use client';

import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { getVerifiedSessionUser } from '@/lib/api';

import {
  createMemberQrCheckIn,
  fetchMemberDashboard,
} from '@/app/frontend_member/member_dashboard/dashboard_overview/api/member_dashboard_overview.api';
import { MEMBER_DASHBOARD_OVERVIEW_QUERY_KEYS } from '@/app/frontend_member/member_dashboard/dashboard_overview/api/member_dashboard_overview.query_keys';
import { createMemberDashboardIdempotencyKey } from '@/app/frontend_member/member_dashboard/dashboard_overview/utils/member_dashboard_overview.utils';

import type { MemberDashboardQueryTenantScope } from '@/app/frontend_member/member_dashboard/dashboard_overview/types/member_dashboard_overview.types';

export interface CheckInFeedback {
  readonly kind: 'success' | 'error';
  readonly text: string;
}

function useMemberDashboardScope(): { scope: MemberDashboardQueryTenantScope; resolved: boolean } {
  const [state, setState] = useState<{ scope: MemberDashboardQueryTenantScope; resolved: boolean }>({
    scope: {},
    resolved: false,
  });
  // USEEFFECT AUDIT: Resolve verified session identity once on mount so query cache is never unscoped.
  useEffect(() => {
    const controller = new AbortController();
    void getVerifiedSessionUser(controller.signal).then((user) => {
      if (controller.signal.aborted) return;
      setState({
        scope: user ? { tenantId: user.tenantId, branchId: user.branchId, userId: user.id } : {},
        resolved: true,
      });
    });
    return () => controller.abort();
  }, []);
  return state;
}

export function useMemberDashboardQueries() {
  const t = useTranslations('MEMBER_DASHBOARD_OVERVIEW');
  const queryClient = useQueryClient();
  const { scope, resolved: scopeResolved } = useMemberDashboardScope();
  const [feedback, setFeedback] = useState<CheckInFeedback | null>(null);
  const checkInKeyRef = useRef<string | null>(null);

  const dashboardQuery = useQuery({
    queryKey: MEMBER_DASHBOARD_OVERVIEW_QUERY_KEYS.summary(scope),
    enabled: scopeResolved,
    queryFn: async () => {
      const res = await fetchMemberDashboard();
      if (!res.success) {
        if (res.errorCode === 'MEMBER_PORTAL.PROFILE.NOT_FOUND') throw new Error('NOT_FOUND');
        if (res.errorCode === 'NETWORK_ERROR') throw new Error('NETWORK');
        throw new Error('LOAD_FAILED');
      }
      return res.data;
    },
    staleTime: 30_000,
    gcTime: 5 * 60_000,
  });

  const checkInMutation = useMutation({
    mutationFn: async () => {
      if (!checkInKeyRef.current) {
        checkInKeyRef.current = createMemberDashboardIdempotencyKey();
      }
      const res = await createMemberQrCheckIn(checkInKeyRef.current);
      if (!res.success) {
        if (res.errorCode === 'NETWORK_ERROR') throw new Error('NETWORK');
        throw new Error('CHECKIN_FAILED');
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
        queryKey: MEMBER_DASHBOARD_OVERVIEW_QUERY_KEYS.scopedAll(scope),
      });
    },
    onError: (err) => {
      const code = err instanceof Error ? err.message : '';
      const key = code === 'NETWORK' ? 'ERRORS.NETWORK' : 'ERRORS.CHECKIN_FAILED';
      setFeedback({ kind: 'error', text: t(key) });
    },
  });

  const loadErrorText = dashboardQuery.error
    ? t(
        dashboardQuery.error instanceof Error && dashboardQuery.error.message === 'NOT_FOUND'
          ? 'ERRORS.NOT_FOUND'
          : dashboardQuery.error instanceof Error && dashboardQuery.error.message === 'NETWORK'
            ? 'ERRORS.NETWORK'
            : 'ERRORS.LOAD_FAILED',
      )
    : '';

  return {
    data: dashboardQuery.data ?? null,
    isLoading: dashboardQuery.isPending,
    loadErrorText,
    retryLoad: () => void dashboardQuery.refetch(),
    feedback,
    isCheckingIn: checkInMutation.isPending,
    triggerCheckIn: () => {
      if (checkInMutation.isPending) return;
      setFeedback(null);
      checkInMutation.mutate();
    },
  };
}
