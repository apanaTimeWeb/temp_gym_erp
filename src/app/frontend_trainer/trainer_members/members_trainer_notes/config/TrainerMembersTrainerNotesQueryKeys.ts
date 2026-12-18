// RESPONSIBILITY: Tenant/user-scoped TanStack Query keys for members_trainer_notes.

export interface TrainerMembersTrainerNotesQueryScope {
  tenantId?: string;
  userId?: string;
}

const hasScope = (scope?: TrainerMembersTrainerNotesQueryScope): boolean =>
  Boolean(scope && (scope.tenantId || scope.userId));

export const TRAINER_MEMBERS_TRAINER_NOTES_QUERY_KEYS = {
  all: ['trainer', 'members', 'trainer-notes'] as const,
  selector: (scope?: TrainerMembersTrainerNotesQueryScope) =>
    hasScope(scope)
      ? ([...TRAINER_MEMBERS_TRAINER_NOTES_QUERY_KEYS.all, 'selector', scope] as const)
      : ([...TRAINER_MEMBERS_TRAINER_NOTES_QUERY_KEYS.all, 'selector'] as const),
  detail: (id: string, scope?: TrainerMembersTrainerNotesQueryScope) =>
    hasScope(scope)
      ? ([...TRAINER_MEMBERS_TRAINER_NOTES_QUERY_KEYS.all, id, scope] as const)
      : ([...TRAINER_MEMBERS_TRAINER_NOTES_QUERY_KEYS.all, id] as const),
} as const;
