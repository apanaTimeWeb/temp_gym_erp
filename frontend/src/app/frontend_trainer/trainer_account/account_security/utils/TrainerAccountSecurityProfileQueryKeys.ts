// RESPONSIBILITY: Canonical TanStack Query key registry for Trainer Security server state.
import type { TrainerSecurityQueryScope } from '@/app/frontend_trainer/trainer_account/account_security/types/TrainerAccountAccountSecurityAuxiliaryTypes';

const DEFAULT_TENANT_SCOPE = 'no-tenant';
const DEFAULT_BRANCH_SCOPE = 'all';
const DEFAULT_USER_SCOPE = 'anon';

export const TRAINER_ACCOUNT_SECURITY_QUERY_KEYS = {
  all: ['trainer_account_security'] as const,
  posture: (scope?: TrainerSecurityQueryScope) => {
    const tenantId = scope?.tenantId?.trim() || DEFAULT_TENANT_SCOPE;
    const branchId = scope?.branchId?.trim() || DEFAULT_BRANCH_SCOPE;
    const userId = scope?.userId?.trim() || DEFAULT_USER_SCOPE;
    return [...TRAINER_ACCOUNT_SECURITY_QUERY_KEYS.all, tenantId, branchId, userId, 'security_posture'] as const;
  },
} as const;
