// RESPONSIBILITY: Strict TypeScript types for trainer progress comparison rows and snapshot wire DTOs (Rules 3, 59, 62).
// FLOW: Repository rows -> Snapshot builder -> Wire DTOs / ApiSuccess envelopes.

export type ComparisonTrend = 'improving' | 'plateau' | 'declining' | 'insufficient';

/** Raw SQL row selected from TENANT_DB.member_progress_logs (medical_notes_encrypted never selected!). */
export interface RawComparisonLogRow {
  member_id: string;
  recorded_date: Date | string;
  weight_grams: number | null;
  body_fat_bps: number | null;
  measurements_json: unknown;
}

/** Raw SQL row for trainer staff lookup. */
export interface RawComparisonStaffRow {
  id: string;
  full_name: string;
}

/** Raw SQL row for trainer-assigned members. */
export interface RawComparisonMemberRow {
  id: string;
  full_name: string;
}

/** Wire member selector option. */
export interface ComparisonMemberWireData {
  id: string;
  name: string;
}

/** Wire comparison snapshot matching FE TrainerProgressTrackingComparisonMemberSnapshot 1:1. */
export interface ComparisonMemberSnapshotWireData {
  memberId: string;
  memberName: string;
  latestWeightKg: number | null;
  latestBmi: number | null;
  latestBodyFatPercent: number | null;
  latestMuscleMassKg: number | null;
  weightChangeKg: number | null;
  bodyFatChange: number | null;
  muscleMassChange: number | null;
  totalEntries: number;
  trend: ComparisonTrend;
}

/** Simple envelope payload consumed by ResponseInterceptor. */
export interface ComparisonSimpleResult<T> {
  message: string;
  data: T;
}
