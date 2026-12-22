// RESPONSIBILITY: Resolves deterministic tenant/branch/user scope for Leave Requests TanStack Query keys.
import { getUser } from '@/lib/api';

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

/** Returns deterministic `{ tenantId, branchId, userId }` scope from host identity accessor. */
export function resolveLeaveRequestsQueryScope(): TrainerScheduleQueryTenantScope {
  const user = typeof getUser === 'function' ? (getUser() as SessionIdentityLike | null) : null;
  return normalizeLeaveRequestsQueryScope(user);
}
