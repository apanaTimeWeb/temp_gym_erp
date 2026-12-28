// RESPONSIBILITY: Strict TypeScript types for member progress logs, measurements JSON, wire DTOs, and envelopes (Rules 3, 59, 62).
// FLOW: Repository rows -> Domain -> Mapper -> Wire DTOs / ApiSuccess envelopes.

import type {
  TRAINER_PROGRESS_SORT_DIRECTIONS,
  TRAINER_PROGRESS_SORT_FIELDS,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-constants/trainer-coaching-individual-progress.constants';
import type { PaginationMeta } from '@/core/types/pagination.types';

export type TrainerProgressSortField = (typeof TRAINER_PROGRESS_SORT_FIELDS)[number];
export type TrainerProgressSortDirection = (typeof TRAINER_PROGRESS_SORT_DIRECTIONS)[number];

/** Structured metadata persisted inside TENANT_DB.member_progress_logs.measurements_json. */
export interface ProgressMeasurementsJson {
  heightCm?: number;
  muscleMassKg?: number;
  chestCm?: number;
  waistCm?: number;
  hipCm?: number;
  recordedBy?: string;
  bloodPressure?: string;
  restingHeartRate?: number;
  vo2Max?: number;
  progressPhotos?: string[];
}

/** Raw SQL row selected from TENANT_DB.member_progress_logs. */
export interface RawProgressLogRow {
  id: string;
  member_id: string;
  trainer_staff_id: string;
  recorded_date: Date | string;
  weight_grams: number | null;
  body_fat_bps: number | null;
  measurements_json: unknown;
  medical_notes_encrypted: string | null;
}

/** Raw SQL row for trainer staff lookup. */
export interface RawProgressStaffRow {
  id: string;
  full_name: string;
  primary_branch_id: string | null;
}

/** Raw SQL row for trainer-assigned member lookup. */
export interface RawProgressMemberRow {
  id: string;
  full_name: string;
}

/** Wire member item matching FE TrainerProgressTrackingProgressMemberBasicSchema 1:1. */
export interface ProgressMemberBasicWireData {
  id: string;
  name: string;
}

/** Wire entry item matching FE TrainerProgressTrackingProgressEntrySchema 1:1. */
export interface ProgressEntryWireData {
  id: string;
  memberId: string;
  date: string;
  weightKg: number;
  heightCm: number;
  bmi: number;
  bodyFatPercent: number | null;
  muscleMassKg: number | null;
  chestCm: number | null;
  waistCm: number | null;
  hipCm: number | null;
  notes: string | null;
  recordedBy: string;
  bloodPressure: string | null;
  restingHeartRate: number | null;
  vo2Max: number | null;
  progressPhotos?: string[];
}

/** Wire paginated entries payload matching FE TrainerProgressTrackingEntriesResponseSchema 1:1. */
export interface ProgressEntriesListWireData {
  entries: ProgressEntryWireData[];
  total: number;
  page: number;
  limit: number;
}

/** Wire summary payload matching FE TrainerProgressTrackingProgressSummarySchema 1:1. */
export interface ProgressSummaryWireData {
  memberId: string;
  memberName: string;
  totalEntries: number;
  latestEntry: ProgressEntryWireData | null;
  firstEntry: ProgressEntryWireData | null;
  weightChangeKg: number;
  bmiChange: number;
}

/** Simple envelope payload consumed by ResponseInterceptor. */
export interface ProgressSimpleResult<T> {
  message: string;
  data: T;
}

/** Paginated response consumed by ResponseInterceptor. */
export interface ProgressPaginatedResult {
  message: string;
  data: ProgressEntriesListWireData;
  meta: PaginationMeta;
}

/** Canonical command envelope. */
export type ProgressCommandEnvelope<T> = {
  success: true;
  message: string;
  data: T;
  requestId: string;
};

/** Command outcome carrying HTTP status and replay flag. */
export interface ProgressCommandOutcome<T> {
  statusCode: number;
  replayed: boolean;
  body: ProgressCommandEnvelope<T>;
}
