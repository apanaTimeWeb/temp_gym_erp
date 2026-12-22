// RESPONSIBILITY: Canonical TanStack Query key registry for Trainer Profile server state.
import type { TrainerProfileQueryScope } from '@/app/frontend_trainer/trainer_account/account_personal_profile/types/TrainerAccountPersonalProfileProfileTypes';

const DEFAULT_TENANT_SCOPE = 'no-tenant';
const DEFAULT_BRANCH_SCOPE = 'all';
const DEFAULT_USER_SCOPE = 'anon';

export const TRAINER_PROFILE_QUERY_KEYS = {
  all: ['trainer_profile'] as const,
  profile: (scope?: TrainerProfileQueryScope) => {
    const tenantId = scope?.tenantId?.trim() || DEFAULT_TENANT_SCOPE;
    const branchId = scope?.branchId?.trim() || DEFAULT_BRANCH_SCOPE;
    const userId = scope?.userId?.trim() || DEFAULT_USER_SCOPE;
    return [...TRAINER_PROFILE_QUERY_KEYS.all, tenantId, branchId, userId, 'profile'] as const;
  },
} as const;
