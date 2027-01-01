// RESPONSIBILITY: Derives a deterministic TanStack Query tenant/branch/user scope for Trainer Members Directory and Profile.
import { useMemo } from 'react';
import { usePermissions } from '@/lib/usePermissions';

export interface TrainerMembersSessionIdentityInput {
  id?: string | null;
  tenantId?: string | null;
  gymId?: string | null;
  branchId?: string | null;
}

export interface TrainerMembersQueryTenantScope {
  tenantId: string;
  branchId: string;
  userId: string;
}

export const DEFAULT_TRAINER_MEMBERS_QUERY_SCOPE: TrainerMembersQueryTenantScope = {
  tenantId: 'no-tenant',
  branchId: 'all',
  userId: 'anon',
};

export function getTrainerMembersQueryScope(
  sessionUser: TrainerMembersSessionIdentityInput | null | undefined,
): TrainerMembersQueryTenantScope {
  const tenantId =
    sessionUser?.tenantId?.trim() ||
    sessionUser?.gymId?.trim() ||
    DEFAULT_TRAINER_MEMBERS_QUERY_SCOPE.tenantId;
  const branchId = sessionUser?.branchId?.trim() || DEFAULT_TRAINER_MEMBERS_QUERY_SCOPE.branchId;
  const userId = sessionUser?.id?.trim() || DEFAULT_TRAINER_MEMBERS_QUERY_SCOPE.userId;
  return {
    tenantId,
    branchId,
    userId,
  };
}

/** Reactive hook deriving deterministic `{ tenantId, branchId, userId }` slots from verified session identity. */
export function useTrainerMembersQueryScope(): TrainerMembersQueryTenantScope {
  const { user } = usePermissions();
  const identity = user as TrainerMembersSessionIdentityInput | null;
  const id = identity?.id ?? null;
  const tenantId = identity?.tenantId ?? null;
  const gymId = identity?.gymId ?? null;
  const branchId = identity?.branchId ?? null;
  return useMemo(() => getTrainerMembersQueryScope({ id, tenantId, gymId, branchId }), [id, tenantId, gymId, branchId]);
}
