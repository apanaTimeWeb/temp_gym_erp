// RESPONSIBILITY: Canonical TanStack Query key registry for Trainer Security server state.
export interface TrainerSecurityQueryScope {
  tenantId?: string;
  userId?: string;
}

export const TRAINER_ACCOUNT_SECURITY_QUERY_KEYS = {
  all: ['trainer_profile'] as const,
  profile: (scope?: TrainerSecurityQueryScope) => {
    const hasScope = Boolean(scope?.tenantId || scope?.userId);
    return hasScope
      ? ([...TRAINER_ACCOUNT_SECURITY_QUERY_KEYS.all, 'profile', { tenantId: scope?.tenantId ?? null, userId: scope?.userId ?? null }] as const)
      : ([...TRAINER_ACCOUNT_SECURITY_QUERY_KEYS.all, 'profile'] as const);
  },
} as const;
