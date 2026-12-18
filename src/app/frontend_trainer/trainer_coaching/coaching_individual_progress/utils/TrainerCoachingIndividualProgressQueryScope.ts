// RESPONSIBILITY: Resolves tenant and user scope for Individual Progress TanStack Query keys.
import { getUser } from '@/lib/api';
import type { TrainerProgressQueryTenantScope } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/utils/TrainerCoachingIndividualProgressProgressTrackingQueryKeys';

/** Returns `{ tenantId, userId }` scope when authenticated, or `undefined` cleanly. */
export function resolveIndividualProgressQueryScope(): TrainerProgressQueryTenantScope | undefined {
  const user = typeof getUser === 'function' ? getUser() : null;
  if (!user) return undefined;
  const tenantId = user.tenantId ?? user.gymId;
  const userId = user.id;
  if (!tenantId && !userId) return undefined;
  return { ...(tenantId ? { tenantId } : {}), ...(userId ? { userId } : {}) };
}
