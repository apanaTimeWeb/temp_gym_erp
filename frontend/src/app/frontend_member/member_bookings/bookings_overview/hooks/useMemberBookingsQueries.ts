// RESPONSIBILITY: Scoped TanStack Query v5 hook for Member Bookings & Plans (enabled after verified session scope).
'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { getVerifiedSessionUser } from '@/lib/api';

import { fetchMemberBookings } from '@/app/frontend_member/member_bookings/bookings_overview/api/member_bookings_overview.api';
import { MEMBER_BOOKINGS_OVERVIEW_QUERY_KEYS } from '@/app/frontend_member/member_bookings/bookings_overview/api/member_bookings_overview.query_keys';

import type { MemberBookingsQueryTenantScope } from '@/app/frontend_member/member_bookings/bookings_overview/types/member_bookings_overview.types';

export function useMemberBookingsQueries() {
  const t = useTranslations('MEMBER_BOOKINGS_OVERVIEW');
  const [session, setSession] = useState<{ scope: MemberBookingsQueryTenantScope; resolved: boolean }>({
    scope: {},
    resolved: false,
  });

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

  const query = useQuery({
    queryKey: MEMBER_BOOKINGS_OVERVIEW_QUERY_KEYS.list(session.scope),
    enabled: session.resolved,
    queryFn: async () => {
      const res = await fetchMemberBookings();
      if (!res.success) {
        throw new Error(res.errorCode === 'NETWORK_ERROR' ? 'NETWORK' : 'LOAD_FAILED');
      }
      return res.data;
    },
    staleTime: 30_000,
    gcTime: 5 * 60_000,
  });

  const errorText = query.error
    ? t(
        query.error instanceof Error && query.error.message === 'NETWORK'
          ? 'ERRORS.NETWORK'
          : 'ERRORS.LOAD_FAILED',
      )
    : '';

  return {
    data: query.data ?? null,
    isLoading: !session.resolved || query.isPending,
    errorText,
    retryLoad: () => void query.refetch(),
  };
}
