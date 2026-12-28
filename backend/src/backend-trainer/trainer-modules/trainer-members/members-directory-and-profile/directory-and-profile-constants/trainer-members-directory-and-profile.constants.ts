// RESPONSIBILITY: Centralizes immutable constants, bounds, event names, error codes, and allowlists for trainer members directory & profile (Rules 5, 50, 64, 92, 95, 107).
// FLOW: Controllers / DTOs / Services / Repositories / Exceptions -> immutable constants.

/** Canonical member status filter values matching FE url/filter controls (Rule 95). */
export const TRAINER_MEMBERS_STATUS_FILTERS = [
  'All',
  'ACTIVE',
  'PENDING',
  'EXPIRED',
  'EXPIRING_SOON',
  'NEW',
] as const;

/** Progress status filter values matching FE schema (CONTRACT_MISSING on DB column). */
export const TRAINER_MEMBERS_PROGRESS_FILTERS = [
  'All',
  'Good',
  'Average',
  'Needs Attention',
] as const;

/** Allowlisted sort columns preventing SQL injection (Rule 92). */
export const TRAINER_MEMBERS_SORT_FIELDS = [
  'id',
  'name',
  'status',
  'expiryDate',
  'progressStatus',
] as const;

/** Sort direction allowlist. */
export const TRAINER_MEMBERS_SORT_DIRECTIONS = ['asc', 'desc'] as const;

/** Broadcast audience enum matching FE TrainerMembersBroadcastAudienceValues. */
export const TRAINER_MEMBERS_BROADCAST_AUDIENCES = [
  'ALL',
  'PT_ONLY',
  'ATTENTION_ONLY',
] as const;

/** Broadcast channel enum matching FE TrainerMembersBroadcastChannelValues. */
export const TRAINER_MEMBERS_BROADCAST_CHANNELS = ['WHATSAPP', 'EMAIL', 'PUSH'] as const;

/** Canonical endpoint keys persisted in TENANT_DB.idempotency_keys (Rule 103). */
export const TRAINER_MEMBERS_ENDPOINTS = {
  UPDATE_MEMBER: (id: string): string => `PATCH:/api/v1/trainer/trainer_members/${id}`,
  ADD_NOTE: (id: string): string => `POST:/api/v1/trainer/trainer_members/${id}/notes`,
  SEND_BROADCAST: 'POST:/api/v1/trainer/trainer_members/broadcast',
} as const;

/** Local domain event names mirrored in host src/core/event-registry.constants.ts (Rule 50). */
export const TRAINER_MEMBERS_EVENTS = {
  MEMBER_UPDATED: 'TRAINER_MEMBERS.MEMBER.UPDATED',
  DIET_ASSIGNED: 'TRAINER_MEMBERS.DIET.ASSIGNED',
  WORKOUT_ASSIGNED: 'TRAINER_MEMBERS.WORKOUT.ASSIGNED',
  NOTE_CREATED: 'TRAINER_MEMBERS.NOTE.CREATED',
  BROADCAST_REQUESTED: 'TRAINER_MEMBERS.BROADCAST.REQUESTED',
} as const;

/** Machine-readable error codes following DOMAIN.ENTITY.REASON (Rule 64). */
export const TRAINER_MEMBERS_ERROR_CODES = {
  UNAUTHENTICATED: 'TRAINER_MEMBERS.AUTH.REQUIRED',
  TRAINER_PROFILE_NOT_FOUND: 'TRAINER_MEMBERS.TRAINER.NOT_FOUND',
  MEMBER_NOT_FOUND: 'TRAINER_MEMBERS.MEMBER.NOT_FOUND',
  PLAN_NOT_FOUND: 'TRAINER_MEMBERS.PLAN.NOT_FOUND',
  INVALID_NOTE: 'TRAINER_MEMBERS.NOTE.INVALID',
  INVALID_BROADCAST: 'TRAINER_MEMBERS.BROADCAST.INVALID',
} as const;

/** Query and mutation field bounds matched 1:1 with FE schemas (Rule 3). */
export const TRAINER_MEMBERS_BOUNDS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 50,
  MIN_LIMIT: 1,
  MAX_LIMIT: 100,
  MAX_SEARCH_LENGTH: 120,
  MAX_NOTE_LENGTH: 2000,
  MAX_SUBJECT_LENGTH: 160,
  MAX_MESSAGE_LENGTH: 2000,
  EXPIRING_SOON_DAYS: 7,
  NEW_MEMBER_DAYS: 30,
} as const;

/** Public safe fallback messages mirrored in EN locale JSON (Rule 107). */
export const TRAINER_MEMBERS_MESSAGES = {
  LIST_LOADED: 'Members fetched successfully.',
  STATS_LOADED: 'Stats fetched successfully.',
  DETAIL_LOADED: 'Member fetched successfully.',
  UPDATED: 'Member updated successfully.',
  NOTE_SAVED: 'Note saved.',
  ATTENDANCE_LOADED: 'Attendance fetched successfully.',
  PROGRESS_LOADED: 'Member progress fetched successfully.',
  DIET_PLANS_LOADED: 'Member diet plans fetched successfully.',
  WORKOUT_PLANS_LOADED: 'Member workout plans fetched successfully.',
  BROADCAST_SUMMARY_LOADED: 'Broadcast summary fetched successfully.',
  UNAUTHENTICATED: 'Authentication is required to access trainer members.',
  TRAINER_PROFILE_NOT_FOUND: 'Active trainer staff profile was not found for this workspace.',
  MEMBER_NOT_FOUND: 'Assigned member was not found for this trainer.',
  PLAN_NOT_FOUND: 'Selected diet or workout plan was not found in this gym.',
  INVALID_NOTE: 'Note text must not be empty.',
  INVALID_BROADCAST: 'Broadcast message must not be empty.',
} as const;

/** Audit entity labels for immutable audit_logs (Rule 30). */
export const TRAINER_MEMBERS_AUDIT_ENTITIES = {
  MEMBERS: 'members',
  TRAINER_NOTES: 'trainer_notes',
  BROADCAST: 'trainer_broadcasts',
} as const;
