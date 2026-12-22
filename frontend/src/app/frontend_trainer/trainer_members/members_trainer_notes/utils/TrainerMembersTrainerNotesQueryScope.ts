// RESPONSIBILITY: Derives a deterministic TanStack Query tenant/branch/user scope for Trainer Member Notes.
export interface TrainerMembersTrainerNotesSessionInput {
  id?: string | null;
  tenantId?: string | null;
  gymId?: string | null;
  branchId?: string | null;
}

export interface TrainerMembersTrainerNotesQueryTenantScope {
  tenantId: string;
  branchId: string;
  userId: string;
}

export const DEFAULT_TRAINER_MEMBERS_TRAINER_NOTES_QUERY_SCOPE: TrainerMembersTrainerNotesQueryTenantScope = {
  tenantId: 'no-tenant',
  branchId: 'all',
  userId: 'anon',
};

export function getTrainerMembersTrainerNotesQueryScope(
  sessionUser: TrainerMembersTrainerNotesSessionInput | null | undefined,
): TrainerMembersTrainerNotesQueryTenantScope {
  const tenantId =
    sessionUser?.tenantId?.trim() ||
    sessionUser?.gymId?.trim() ||
    DEFAULT_TRAINER_MEMBERS_TRAINER_NOTES_QUERY_SCOPE.tenantId;
  const branchId =
    sessionUser?.branchId?.trim() || DEFAULT_TRAINER_MEMBERS_TRAINER_NOTES_QUERY_SCOPE.branchId;
  const userId =
    sessionUser?.id?.trim() || DEFAULT_TRAINER_MEMBERS_TRAINER_NOTES_QUERY_SCOPE.userId;
  return {
    tenantId,
    branchId,
    userId,
  };
}
