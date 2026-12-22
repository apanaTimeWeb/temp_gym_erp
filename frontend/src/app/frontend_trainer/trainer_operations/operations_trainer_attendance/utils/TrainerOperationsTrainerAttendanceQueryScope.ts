// RESPONSIBILITY: Resolves deterministic tenant/branch/user scope for Trainer Self-Attendance TanStack Query keys.
import { getUser } from '@/lib/api';

export interface TrainerAttendanceQueryTenantScope {
  tenantId: string;
  branchId: string;
  userId: string;
}

export const DEFAULT_TRAINER_SELF_ATTENDANCE_QUERY_SCOPE: TrainerAttendanceQueryTenantScope = {
  tenantId: 'no-tenant',
  branchId: 'all',
  userId: 'anon',
};

interface SessionIdentityLike {
  id?: string | number | null;
  tenantId?: string | number | null;
  gymId?: string | number | null;
  branchId?: string | number | null;
}

export function normalizeTrainerAttendanceQueryScope(
  sessionUser: SessionIdentityLike | null | undefined,
): TrainerAttendanceQueryTenantScope {
  const tenantRaw = sessionUser?.tenantId ?? sessionUser?.gymId;
  const tenantId =
    tenantRaw !== undefined && tenantRaw !== null && String(tenantRaw).trim()
      ? String(tenantRaw).trim()
      : DEFAULT_TRAINER_SELF_ATTENDANCE_QUERY_SCOPE.tenantId;
  const branchId =
    sessionUser?.branchId !== undefined && sessionUser?.branchId !== null && String(sessionUser.branchId).trim()
      ? String(sessionUser.branchId).trim()
      : DEFAULT_TRAINER_SELF_ATTENDANCE_QUERY_SCOPE.branchId;
  const userId =
    sessionUser?.id !== undefined && sessionUser?.id !== null && String(sessionUser.id).trim()
      ? String(sessionUser.id).trim()
      : DEFAULT_TRAINER_SELF_ATTENDANCE_QUERY_SCOPE.userId;
  return { tenantId, branchId, userId };
}

/** Returns deterministic `{ tenantId, branchId, userId }` scope from host identity accessor. */
export function resolveTrainerAttendanceQueryScope(): TrainerAttendanceQueryTenantScope {
  const user = typeof getUser === 'function' ? (getUser() as SessionIdentityLike | null) : null;
  return normalizeTrainerAttendanceQueryScope(user);
}
