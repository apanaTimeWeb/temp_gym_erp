// RESPONSIBILITY: Centralizes immutable constants, bounds, event names, and error codes for trainer notes (Rules 5, 50, 64, 107).
// FLOW: Controllers / DTOs / Services / Repositories / Exceptions -> immutable constants.

/** Canonical endpoint keys stored in TENANT_DB.idempotency_keys (Rule 103). */
export const TRAINER_NOTES_ENDPOINTS = {
  UPDATE_NOTE: (memberId: string, noteId: string): string =>
    `PATCH:/api/v1/trainer/trainer_members/${memberId}/notes/${noteId}`,
  DELETE_NOTE: (memberId: string, noteId: string): string =>
    `DELETE:/api/v1/trainer/trainer_members/${memberId}/notes/${noteId}`,
} as const;

/** Local domain event names mirrored in host src/core/event-registry.constants.ts (Rule 50). */
export const TRAINER_NOTES_EVENTS = {
  UPDATED: 'TRAINER_NOTES.NOTE.UPDATED',
  DELETED: 'TRAINER_NOTES.NOTE.DELETED',
} as const;

/** Machine-readable error codes following DOMAIN.ENTITY.REASON (Rule 64). */
export const TRAINER_NOTES_ERROR_CODES = {
  UNAUTHENTICATED: 'TRAINER_NOTES.AUTH.REQUIRED',
  TRAINER_NOT_FOUND: 'TRAINER_NOTES.TRAINER.NOT_FOUND',
  MEMBER_NOT_FOUND: 'TRAINER_NOTES.MEMBER.NOT_FOUND',
  NOTE_NOT_FOUND: 'TRAINER_NOTES.NOTE.NOT_FOUND',
  INVALID_NOTE: 'TRAINER_NOTES.NOTE.INVALID',
} as const;

/** Exact text bounds matched 1:1 to FE TrainerMembersTrainerNotesFormSchema (Rule 3). */
export const TRAINER_NOTES_BOUNDS = {
  MIN_TEXT_LENGTH: 1,
  MAX_TEXT_LENGTH: 2000,
} as const;

/** Safe English fallback messages mirrored in EN locale bundle (Rule 107). */
export const TRAINER_NOTES_MESSAGES = {
  SELECTOR_LOADED: 'Member options fetched.',
  UPDATED: 'Trainer note updated.',
  DELETED: 'Trainer note deleted.',
  UNAUTHENTICATED: 'Authentication is required to access trainer notes.',
  TRAINER_NOT_FOUND: 'Active trainer staff profile was not found for this workspace.',
  MEMBER_NOT_FOUND: 'Assigned member was not found for this trainer.',
  NOTE_NOT_FOUND: 'Trainer note not found for this member.',
  INVALID_NOTE: 'Note text must not be empty.',
} as const;

/** Audit entity name stored in immutable audit_logs (Rule 30). */
export const TRAINER_NOTES_AUDIT_ENTITY = 'trainer_notes' as const;
