// RESPONSIBILITY: Resolves tenant and user scope for Coaching Sessions TanStack Query keys.
import { getUser } from '@/lib/api';
import type { TrainerSessionsQueryTenantScope } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/config/TrainerCoachingSessionsQueryKeys';

/** Returns `{ tenantId, userId }` scope when authenticated, or `undefined` cleanly. */
export function resolveSessionsQueryScope(): TrainerSessionsQueryTenantScope | undefined {
  const user = typeof getUser === 'function' ? getUser() : null;
  if (!user) return undefined;
  const tenantId = user.tenantId ?? user.gymId;
  const userId = user.id;
  if (!tenantId && !userId) return undefined;
  return { ...(tenantId ? { tenantId } : {}), ...(userId ? { userId } : {}) };
}
