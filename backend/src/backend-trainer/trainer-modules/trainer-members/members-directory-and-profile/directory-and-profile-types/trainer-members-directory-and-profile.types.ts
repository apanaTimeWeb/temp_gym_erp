// RESPONSIBILITY: Declares internal SQL rows, filter inputs, wire DTO shapes, and command envelopes (Rules 4, 28, 70, 82).
// FLOW: Repositories -> raw rows -> Mapper/Domain -> Wire responses.

import type {
  TRAINER_MEMBERS_BROADCAST_AUDIENCES,
  TRAINER_MEMBERS_BROADCAST_CHANNELS,
  TRAINER_MEMBERS_PROGRESS_FILTERS,
  TRAINER_MEMBERS_SORT_DIRECTIONS,
  TRAINER_MEMBERS_SORT_FIELDS,
  TRAINER_MEMBERS_STATUS_FILTERS,
} from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-constants/trainer-members-directory-and-profile.constants';
import type { PaginationMeta } from '@/core/types/pagination.types';
import type { HttpStatus } from '@nestjs/common';

export type TrainerMembersStatusFilter = (typeof TRAINER_MEMBERS_STATUS_FILTERS)[number];
export type TrainerMembersProgressFilter = (typeof TRAINER_MEMBERS_PROGRESS_FILTERS)[number];
export type TrainerMembersSortField = (typeof TRAINER_MEMBERS_SORT_FIELDS)[number];
export type TrainerMembersSortDirection = (typeof TRAINER_MEMBERS_SORT_DIRECTIONS)[number];
export type TrainerMembersBroadcastAudience = (typeof TRAINER_MEMBERS_BROADCAST_AUDIENCES)[number];
export type TrainerMembersBroadcastChannel = (typeof TRAINER_MEMBERS_BROADCAST_CHANNELS)[number];

/** Raw SQL row representing authenticated trainer's staff record. */
export interface RawTrainerStaffIdentityRow {
  id: string;
  full_name: string;
  primary_branch_id: string;
}

/** Raw SQL row from TENANT_DB.members joined with branch, active sub/plan, PT assignment, diet/workout, blacklist. */
export interface RawTrainerMemberRow {
  id: string;
  member_code: string;
  full_name: string;
  email: string | null;
  phone: string;
  gender: string | null;
  address: string | null;
  branch_name: string | null;
  plan_id: string | null;
  plan_name: string | null;
  plan_tier: string | null;
  duration_days: number | null;
  status: string;
  joined_date: string | null;
  expiry_date: string | null;
  photo_url: string | null;
  created_at: Date | string;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  blood_group: string | null;
  medical_history: string | null;
  pt_trainer_staff_id: string | null;
  pt_trainer_name: string | null;
  pt_package_name: string | null;
  pt_total_sessions: number | null;
  pt_completed_sessions: number | null;
  pt_remaining_sessions: number | null;
  pt_start_date: string | null;
  pt_end_date: string | null;
  assigned_diet_id: string | null;
  assigned_diet_title: string | null;
  assigned_diet_goal: string | null;
  assigned_diet_calories: number | null;
  assigned_diet_protein: number | null;
  assigned_diet_carbs: number | null;
  assigned_diet_fats: number | null;
  assigned_diet_desc: string | null;
  assigned_diet_plan_json: Record<string, unknown> | null;
  assigned_workout_id: string | null;
  assigned_workout_title: string | null;
  assigned_workout_level: string | null;
  assigned_workout_duration: string | null;
  assigned_workout_goal: string | null;
  assigned_workout_days: number | null;
  assigned_workout_plan_json: Record<string, unknown> | null;
  is_blacklisted: boolean | null;
  blacklist_reason: string | null;
}

/** Raw SQL row from TENANT_DB.trainer_notes. */
export interface RawTrainerNoteRow {
  id: string;
  note_text: string;
  created_at: Date | string;
}

/** Raw SQL row from TENANT_DB.diet_plans. */
export interface RawDietPlanRow {
  id: string;
  title: string;
  goal: string;
  calories_target: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fats_g: number | null;
  description: string | null;
  plan_json: Record<string, unknown> | null;
}

/** Raw SQL row from TENANT_DB.workout_plans. */
export interface RawWorkoutPlanRow {
  id: string;
  title: string;
  level: string;
  duration: string;
  goal: string | null;
  days_count: number;
  plan_json: Record<string, unknown> | null;
}

/** Raw SQL row from TENANT_DB.attendance_records. */
export interface RawMemberAttendanceRow {
  attendance_date: string;
  status: string;
}

/** Raw SQL row from TENANT_DB.member_progress_logs (never selects medical_notes_encrypted). */
export interface RawMemberProgressRow {
  id: string;
  member_id: string;
  recorded_date: string;
  weight_grams: number | null;
  body_fat_bps: number | null;
  measurements_json: Record<string, unknown> | null;
}

/** Validated repository filter criteria for trainer member roster. */
export interface TrainerMembersFilterParams {
  gymId: string;
  branchId: string | null;
  trainerStaffId: string;
  search: string;
  status: TrainerMembersStatusFilter;
  progressStatus: TrainerMembersProgressFilter;
  page: number;
  limit: number;
  sortBy: TrainerMembersSortField;
  sortDirection: TrainerMembersSortDirection;
}

/** Wire DTO shapes matching FE Zod schemas 1:1. */
export interface TrainerMemberNoteWire {
  id: string;
  text: string;
  date: string;
}

export interface TrainerDietSnapshotWire {
  id?: string;
  name: string;
  goal?: string;
  calories?: number;
  protein?: number;
  carbs?: number;
  fats?: number;
  description?: string;
  meals?: Array<string | Record<string, unknown>>;
}

export interface TrainerWorkoutSnapshotWire {
  id?: string;
  name: string;
  level?: string;
  duration?: string;
  focus?: string;
  days?: number;
  workoutExercises?: Array<Record<string, unknown>>;
}

export interface TrainerMemberWireData {
  id: string;
  name: string;
  email: string;
  phone: string;
  gender: string;
  address?: string;
  branch: string;
  planId: string;
  plan?: { id: string; name: string; tier: string };
  billingCycle: string;
  status: string;
  joinDate: string;
  expiryDate: string;
  photo?: string;
  createdAt: string;
  assignedTrainerId?: string;
  assignedTrainerName?: string;
  isPT: boolean;
  ptPackage?: {
    packageName?: string;
    totalSessions?: number;
    completedSessions?: number;
    remainingSessions?: number;
    startDate?: string;
    expiryDate?: string;
  };
  assignedDietId?: string;
  assignedDiet?: TrainerDietSnapshotWire;
  assignedWorkoutId?: string;
  assignedWorkout?: TrainerWorkoutSnapshotWire;
  trainerNotes?: TrainerMemberNoteWire[];
  emergencyContact?: string;
  bloodGroup?: string;
  medicalHistory?: string[];
  membershipNumber?: string;
  isBlacklisted?: boolean;
  blacklistReason?: string;
}

export interface TrainerMembersListWireData {
  members: TrainerMemberWireData[];
  total: number;
  page: number;
  limit: number;
}

export interface TrainerMembersPaginatedResult {
  message: string;
  data: TrainerMembersListWireData;
  meta: PaginationMeta;
}

export interface TrainerMembersStatsWireData {
  total: number;
  active: number;
  pending: number;
  expired: number;
}

export interface TrainerMemberAttendanceDayWire {
  day: number;
  status: string;
}

export interface TrainerMemberProgressEntryWire {
  id: string;
  memberId: string;
  date: string;
  weightKg: number;
  heightCm?: number | null;
  bmi?: number | null;
  bodyFatPercent?: number | null;
  muscleMassKg?: number | null;
  chestCm?: number | null;
  waistCm?: number | null;
}

export interface TrainerBroadcastSummaryWireData {
  totalCount: number;
  ptCount: number;
  attentionCount: number;
}

export interface TrainerBroadcastSendResultWireData {
  recipientCount: number;
  audience: TrainerMembersBroadcastAudience;
  channel: TrainerMembersBroadcastChannel;
  sentAt: string;
}

export interface TrainerMembersCommandEnvelope<TData> {
  success: true;
  message: string;
  data: TData;
  requestId: string;
}

export interface TrainerMembersCommandResult<TData> {
  replayed: boolean;
  statusCode: HttpStatus;
  body: TrainerMembersCommandEnvelope<TData>;
}
