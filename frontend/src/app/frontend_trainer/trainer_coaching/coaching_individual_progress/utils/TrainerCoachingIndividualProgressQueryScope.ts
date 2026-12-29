// RESPONSIBILITY: Resolves deterministic tenant, branch, and user scope for Individual Progress TanStack Query keys.
import { useMemo } from 'react';
import { getUser } from '@/lib/api';
import { usePermissions } from '@/lib/usePermissions';
import type { TrainerProgressQueryTenantScope } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/types/TrainerCoachingIndividualProgressProgressTrackingQueryTypes';

interface SessionIdentityLike {
  id?: string | number | null;
  tenantId?: string | number | null;
  branchId?: string | number | null;
}

function normalizeScope(user: SessionIdentityLike | null | undefined): TrainerProgressQueryTenantScope {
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

/** Reactive hook deriving deterministic `{ tenantId, branchId, userId }` slots from verified session identity. */
export function useIndividualProgressQueryScope(): TrainerProgressQueryTenantScope {
  const { user } = usePermissions();
  const identity = user as SessionIdentityLike | null;
  const tenantId = identity?.tenantId ?? null;
  const branchId = identity?.branchId ?? null;
  const id = identity?.id ?? null;
  return useMemo(() => normalizeScope({ id, tenantId, branchId }), [id, tenantId, branchId]);
}

/** Synchronous fallback scope resolver retained for pure utility/test consumers. */
export function resolveIndividualProgressQueryScope(): TrainerProgressQueryTenantScope {
  const user = typeof getUser === 'function' ? (getUser() as SessionIdentityLike | null) : null;
  return normalizeScope(user);
}
