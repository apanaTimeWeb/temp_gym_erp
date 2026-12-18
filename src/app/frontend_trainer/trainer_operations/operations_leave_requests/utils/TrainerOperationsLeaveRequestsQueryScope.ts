// RESPONSIBILITY: Resolves tenant and user scope for Leave Requests TanStack Query keys.
import { getUser } from '@/lib/api';
import type { TrainerScheduleQueryTenantScope } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/utils/TrainerOperationsLeaveRequestsScheduleQueryKeys';

/** Returns `{ tenantId, userId }` scope when authenticated, or `undefined` cleanly. */
export function resolveLeaveRequestsQueryScope(): TrainerScheduleQueryTenantScope | undefined {
  const user = typeof getUser === 'function' ? getUser() : null;
  if (!user) return undefined;
  const tenantId = user.tenantId ?? user.gymId;
  const userId = user.id;
  if (!tenantId && !userId) return undefined;
  return { ...(tenantId ? { tenantId } : {}), ...(userId ? { userId } : {}) };
}
