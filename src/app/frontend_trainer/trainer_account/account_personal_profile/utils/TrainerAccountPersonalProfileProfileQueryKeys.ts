// RESPONSIBILITY: Canonical TanStack Query key registry for Trainer Profile server state.
export interface TrainerProfileQueryScope {
  tenantId?: string;
  userId?: string;
}

export const TRAINER_PROFILE_QUERY_KEYS = {
  all: ['trainer_profile'] as const,
  profile: (scope?: TrainerProfileQueryScope) => {
    const hasScope = Boolean(scope?.tenantId || scope?.userId);
    return hasScope
      ? ([...TRAINER_PROFILE_QUERY_KEYS.all, 'profile', { tenantId: scope?.tenantId ?? null, userId: scope?.userId ?? null }] as const)
      : ([...TRAINER_PROFILE_QUERY_KEYS.all, 'profile'] as const);
  },
} as const;
