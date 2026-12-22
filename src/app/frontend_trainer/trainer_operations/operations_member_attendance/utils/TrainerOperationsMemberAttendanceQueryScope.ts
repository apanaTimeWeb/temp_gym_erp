// RESPONSIBILITY: Resolves deterministic tenant/branch/user scope for Member Attendance TanStack Query keys.
import { getUser } from '@/lib/api';

export interface TrainerAttendanceQueryTenantScope {
  tenantId: string;
  branchId: string;
  userId: string;
}

export const DEFAULT_TRAINER_MEMBER_ATTENDANCE_QUERY_SCOPE: TrainerAttendanceQueryTenantScope = {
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

export function normalizeMemberAttendanceQueryScope(
  sessionUser: SessionIdentityLike | null | undefined,
): TrainerAttendanceQueryTenantScope {
  const tenantId =
    sessionUser?.tenantId?.trim() ||
    sessionUser?.gymId?.trim() ||
    DEFAULT_TRAINER_MEMBER_ATTENDANCE_QUERY_SCOPE.tenantId;
  const branchId =
    sessionUser?.branchId?.trim() || DEFAULT_TRAINER_MEMBER_ATTENDANCE_QUERY_SCOPE.branchId;
  const userId =
    sessionUser?.id?.trim() || DEFAULT_TRAINER_MEMBER_ATTENDANCE_QUERY_SCOPE.userId;
  return { tenantId, branchId, userId };
}

/** Returns deterministic `{ tenantId, branchId, userId }` scope from host identity accessor. */
export function resolveMemberAttendanceQueryScope(): TrainerAttendanceQueryTenantScope {
  const user = typeof getUser === 'function' ? (getUser() as SessionIdentityLike | null) : null;
  return normalizeMemberAttendanceQueryScope(user);
}
