// RESPONSIBILITY: Resolves deterministic tenant/branch/user scope for Leave Requests TanStack Query keys.
import { useMemo } from 'react';
import { usePermissions } from '@/lib/usePermissions';

export interface TrainerScheduleQueryTenantScope {
  tenantId: string;
  branchId: string;
  userId: string;
}

export const DEFAULT_TRAINER_LEAVE_REQUESTS_QUERY_SCOPE: TrainerScheduleQueryTenantScope = {
  tenantId: 'no-tenant',
  branchId: 'all',
  userId: 'anon',
};

interface SessionIdentityLike {
  id?: string | null;
  tenantId?: string | null;
  gymId?: string | null;
  branchId?: string | null;
}

export function normalizeLeaveRequestsQueryScope(
  sessionUser: SessionIdentityLike | null | undefined,
): TrainerScheduleQueryTenantScope {
  const tenantId =
    sessionUser?.tenantId?.trim() ||
    sessionUser?.gymId?.trim() ||
    DEFAULT_TRAINER_LEAVE_REQUESTS_QUERY_SCOPE.tenantId;
  const branchId =
    sessionUser?.branchId?.trim() || DEFAULT_TRAINER_LEAVE_REQUESTS_QUERY_SCOPE.branchId;
  const userId =
    sessionUser?.id?.trim() || DEFAULT_TRAINER_LEAVE_REQUESTS_QUERY_SCOPE.userId;
  return { tenantId, branchId, userId };
}

/** Reactive hook deriving deterministic `{ tenantId, branchId, userId }` scope from verified session identity. */
export function useLeaveRequestsQueryScope(): TrainerScheduleQueryTenantScope {
  const { user } = usePermissions();
  return useMemo(() => normalizeLeaveRequestsQueryScope(user as SessionIdentityLike | null), [user]);
}
