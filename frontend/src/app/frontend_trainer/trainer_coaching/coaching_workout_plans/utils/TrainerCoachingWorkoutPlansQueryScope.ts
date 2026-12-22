// RESPONSIBILITY: Resolves deterministic tenant, branch, and user scope for Coaching Workout Plans TanStack Query keys.
import { getUser } from '@/lib/api';
import type { TrainerWorkoutQueryTenantScope } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/types/TrainerCoachingWorkoutPlansQueryTypes';

interface SessionIdentityLike {
  id?: string | number | null;
  tenantId?: string | number | null;
  branchId?: string | number | null;
}

/** Always returns deterministic `{ tenantId, branchId, userId }` slots so cache keys never collapse across sessions. */
export function resolveWorkoutPlansQueryScope(): TrainerWorkoutQueryTenantScope {
  const user = typeof getUser === 'function' ? (getUser() as SessionIdentityLike | null) : null;
  const tenantId =
    user?.tenantId !== undefined && user.tenantId !== null && String(user.tenantId).trim().length > 0
      ? String(user.tenantId).trim()
      : 'no-tenant';
  const branchId =
    user?.branchId !== undefined && user.branchId !== null && String(user.branchId).trim().length > 0
      ? String(user.branchId).trim()
      : 'all';
  const userId =
    user?.id !== undefined && user.id !== null && String(user.id).trim().length > 0
      ? String(user.id).trim()
      : 'anon';
  return { tenantId, branchId, userId };
}
