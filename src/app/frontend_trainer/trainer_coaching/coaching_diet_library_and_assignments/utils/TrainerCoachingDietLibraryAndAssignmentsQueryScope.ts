// RESPONSIBILITY: Resolves tenant and user scope for Diet Library TanStack Query keys.
import { getUser } from '@/lib/api';
import type { TrainerLibraryQueryTenantScope } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/config/TrainerCoachingDietLibraryAndAssignmentsQueryKeys';

/** Returns `{ tenantId, userId }` scope when authenticated, or `undefined` cleanly. */
export function resolveDietLibraryQueryScope(): TrainerLibraryQueryTenantScope | undefined {
  const user = typeof getUser === 'function' ? getUser() : null;
  if (!user) return undefined;
  const tenantId = user.tenantId ?? user.gymId;
  const userId = user.id;
  if (!tenantId && !userId) return undefined;
  return { ...(tenantId ? { tenantId } : {}), ...(userId ? { userId } : {}) };
}
