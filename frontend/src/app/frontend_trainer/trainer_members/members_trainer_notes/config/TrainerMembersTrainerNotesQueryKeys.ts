// RESPONSIBILITY: Deterministic tenant/branch/user-scoped TanStack Query keys for members_trainer_notes.
import {
  DEFAULT_TRAINER_MEMBERS_TRAINER_NOTES_QUERY_SCOPE,
  type TrainerMembersTrainerNotesQueryTenantScope,
} from '@/app/frontend_trainer/trainer_members/members_trainer_notes/utils/TrainerMembersTrainerNotesQueryScope';

export type TrainerMembersTrainerNotesQueryScope = Partial<TrainerMembersTrainerNotesQueryTenantScope>;

const normalizeScope = (
  scope?: TrainerMembersTrainerNotesQueryScope,
): TrainerMembersTrainerNotesQueryTenantScope => ({
  tenantId: scope?.tenantId?.trim() || DEFAULT_TRAINER_MEMBERS_TRAINER_NOTES_QUERY_SCOPE.tenantId,
  branchId: scope?.branchId?.trim() || DEFAULT_TRAINER_MEMBERS_TRAINER_NOTES_QUERY_SCOPE.branchId,
  userId: scope?.userId?.trim() || DEFAULT_TRAINER_MEMBERS_TRAINER_NOTES_QUERY_SCOPE.userId,
});

export const TRAINER_MEMBERS_TRAINER_NOTES_QUERY_KEYS = {
  all: ['trainer', 'members', 'trainer-notes'] as const,
  selector: (scope?: TrainerMembersTrainerNotesQueryScope) =>
    [...TRAINER_MEMBERS_TRAINER_NOTES_QUERY_KEYS.all, 'selector', normalizeScope(scope)] as const,
  detail: (id: string, scope?: TrainerMembersTrainerNotesQueryScope) =>
    [...TRAINER_MEMBERS_TRAINER_NOTES_QUERY_KEYS.all, id, normalizeScope(scope)] as const,
} as const;
