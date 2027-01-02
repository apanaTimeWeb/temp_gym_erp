// RESPONSIBILITY: Scoped TanStack Query v5 hook for member subscription history (enabled only after verified session scope).
'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { getVerifiedSessionUser } from '@/lib/api';

import { fetchMemberMemberships } from '@/app/frontend_member/member_membership/membership_overview/api/member_membership_overview.api';
import { MEMBER_MEMBERSHIP_OVERVIEW_QUERY_KEYS } from '@/app/frontend_member/member_membership/membership_overview/api/member_membership_overview.query_keys';

import type { MemberMembershipQueryTenantScope } from '@/app/frontend_member/member_membership/membership_overview/types/member_membership_overview.types';

export function useMemberMembershipQueries() {
  const t = useTranslations('MEMBER_MEMBERSHIP_OVERVIEW');
  const [session, setSession] = useState<{ scope: MemberMembershipQueryTenantScope; resolved: boolean }>({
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
    queryKey: MEMBER_MEMBERSHIP_OVERVIEW_QUERY_KEYS.list(session.scope),
    enabled: session.resolved,
    queryFn: async () => {
      const res = await fetchMemberMemberships();
      if (!res.success) {
        if (res.errorCode === 'NETWORK_ERROR') throw new Error('NETWORK');
        throw new Error('LOAD_FAILED');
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
    items: query.data ?? [],
    isLoading: !session.resolved || query.isPending,
    errorText,
    retryLoad: () => void query.refetch(),
  };
}
