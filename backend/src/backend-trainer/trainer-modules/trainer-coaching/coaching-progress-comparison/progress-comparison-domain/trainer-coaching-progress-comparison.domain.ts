// RESPONSIBILITY: Pure framework-free snapshot delta & trend computation matching FE TrainerProgressTrackingComparisonSnapshotBuilder 1:1 (Rules 56, 71).
// FLOW: QueryService -> buildComparisonSnapshot() -> ComparisonMemberSnapshotWireData.

import { TRAINER_COMPARISON_BOUNDS } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-constants/trainer-coaching-progress-comparison.constants';

import type {
  ComparisonMemberSnapshotWireData,
  ComparisonTrend,
  RawComparisonLogRow,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-types/trainer-coaching-progress-comparison.types';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface NormalizedPoint {
  date: string;
  weightKg: number;
  bmi: number;
  bodyFatPercent: number | null;
  muscleMassKg: number | null;
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function normalizeRow(row: RawComparisonLogRow): NormalizedPoint {
  const meta =
    row.measurements_json && typeof row.measurements_json === 'object' && !Array.isArray(row.measurements_json)
      ? (row.measurements_json as Record<string, unknown>)
      : {};
  const weightKg = row.weight_grams !== null ? Math.round((row.weight_grams / 1000) * 100) / 100 : 0;
  const heightCm =
    typeof meta.heightCm === 'number' && meta.heightCm > 0
      ? meta.heightCm
      : TRAINER_COMPARISON_BOUNDS.DEFAULT_HEIGHT_CM;
  const heightM = heightCm / 100;
  const bmi = heightM > 0 ? Math.round((weightKg / (heightM * heightM)) * 100) / 100 : 0;
  const date = row.recorded_date instanceof Date ? row.recorded_date.toISOString().slice(0, 10) : String(row.recorded_date).slice(0, 10);
  return {
    date,
    weightKg,
    bmi,
    bodyFatPercent: row.body_fat_bps !== null ? Math.round((row.body_fat_bps / 100) * 100) / 100 : null,
    muscleMassKg: typeof meta.muscleMassKg === 'number' ? meta.muscleMassKg : null,
  };
}

/** Parses and deduplicates comma-separated member UUID query param. */
export function parseMemberIdList(raw: string): string[] {
  const items = raw
    .split(',')
    .map((id) => id.trim())
    .filter((id) => UUID_PATTERN.test(id));
  return Array.from(new Set(items));
}

/** Computes exact side-by-side comparison snapshot matching FE trend rules. */
export function buildComparisonSnapshot(
  memberId: string,
  memberName: string,
  rows: RawComparisonLogRow[],
): ComparisonMemberSnapshotWireData {
  if (rows.length === 0) {
    return {
      memberId,
      memberName,
      latestWeightKg: null,
      latestBmi: null,
      latestBodyFatPercent: null,
      latestMuscleMassKg: null,
      weightChangeKg: null,
      bodyFatChange: null,
      muscleMassChange: null,
      totalEntries: 0,
      trend: 'insufficient',
    };
  }
  const points = rows.map(normalizeRow).sort((a, b) => a.date.localeCompare(b.date));
  const first = points[0]!;
  const latest = points[points.length - 1]!;
  const weightChange = points.length >= 2 ? round1(latest.weightKg - first.weightKg) : null;
  const bodyFatChange =
    points.length >= 2 && latest.bodyFatPercent !== null && first.bodyFatPercent !== null
      ? round1(latest.bodyFatPercent - first.bodyFatPercent)
      : null;
  const muscleMassChange =
    points.length >= 2 && latest.muscleMassKg !== null && first.muscleMassKg !== null
      ? round1(latest.muscleMassKg - first.muscleMassKg)
      : null;
  let trend: ComparisonTrend = 'insufficient';
  if (points.length >= 2) {
    const improving =
      (weightChange !== null && weightChange < -0.5) ||
      (muscleMassChange !== null && muscleMassChange > 0.5);
    const plateau =
      weightChange !== null &&
      Math.abs(weightChange) <= 0.5 &&
      (muscleMassChange === null || Math.abs(muscleMassChange) <= 0.3);
    trend = improving ? 'improving' : plateau ? 'plateau' : 'declining';
  }
  return {
    memberId,
    memberName,
    latestWeightKg: latest.weightKg,
    latestBmi: latest.bmi,
    latestBodyFatPercent: latest.bodyFatPercent,
    latestMuscleMassKg: latest.muscleMassKg,
    weightChangeKg: weightChange,
    bodyFatChange,
    muscleMassChange,
    totalEntries: points.length,
    trend,
  };
}
