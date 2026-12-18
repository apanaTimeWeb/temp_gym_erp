// RESPONSIBILITY: Resolves tenant and user scope for Member Attendance TanStack Query keys.
import { getUser } from '@/lib/api';
import type { TrainerAttendanceQueryTenantScope } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/utils/TrainerOperationsMemberAttendanceAttendanceQueryKeys';

/** Returns `{ tenantId, userId }` scope when authenticated, or `undefined` cleanly. */
export function resolveMemberAttendanceQueryScope(): TrainerAttendanceQueryTenantScope | undefined {
  const user = typeof getUser === 'function' ? getUser() : null;
  if (!user) return undefined;
  const tenantId = user.tenantId ?? user.gymId;
  const userId = user.id;
  if (!tenantId && !userId) return undefined;
  return { ...(tenantId ? { tenantId } : {}), ...(userId ? { userId } : {}) };
}
