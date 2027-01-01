// RESPONSIBILITY: Maps TENANT_DB.member_progress_logs rows (with decrypted notes callback) to FE-parity wire DTOs (Rules 53, 56, 82A).
// FLOW: Repository row -> mapProgressRowToWire -> Controller response.

import { TRAINER_PROGRESS_BOUNDS } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-constants/trainer-coaching-individual-progress.constants';
import {
  bpsToPercent,
  calculateBmi,
  gramsToKg,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-domain/trainer-coaching-individual-progress.domain';

import type {
  ProgressEntryWireData,
  ProgressMeasurementsJson,
  ProgressMemberBasicWireData,
  RawProgressLogRow,
  RawProgressMemberRow,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-types/trainer-coaching-individual-progress.types';

function readMeasurements(raw: unknown): ProgressMeasurementsJson {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return raw as ProgressMeasurementsJson;
}

function toDateOnly(value: Date | string): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

/** Maps raw member_progress_logs row using single-conversion unit helpers and decrypted notes. */
export function mapProgressRowToWire(
  row: RawProgressLogRow,
  decryptedNotes: string | null,
): ProgressEntryWireData {
  const m = readMeasurements(row.measurements_json);
  const weightKg = gramsToKg(row.weight_grams);
  const heightCm =
    typeof m.heightCm === 'number' && m.heightCm > 0
      ? m.heightCm
      : TRAINER_PROGRESS_BOUNDS.DEFAULT_HEIGHT_CM;
  const photos = Array.isArray(m.progressPhotos)
    ? m.progressPhotos.filter((url): url is string => typeof url === 'string')
    : undefined;
  return {
    id: row.id,
    memberId: row.member_id,
    date: toDateOnly(row.recorded_date),
    weightKg,
    heightCm,
    bmi: calculateBmi(weightKg, heightCm),
    bodyFatPercent: bpsToPercent(row.body_fat_bps),
    muscleMassKg: typeof m.muscleMassKg === 'number' ? m.muscleMassKg : null,
    chestCm: typeof m.chestCm === 'number' ? m.chestCm : null,
    waistCm: typeof m.waistCm === 'number' ? m.waistCm : null,
    hipCm: typeof m.hipCm === 'number' ? m.hipCm : null,
    notes: decryptedNotes,
    recordedBy: typeof m.recordedBy === 'string' && m.recordedBy.length > 0 ? m.recordedBy : 'Trainer',
    bloodPressure: typeof m.bloodPressure === 'string' ? m.bloodPressure : null,
    restingHeartRate: typeof m.restingHeartRate === 'number' ? m.restingHeartRate : null,
    vo2Max: typeof m.vo2Max === 'number' ? m.vo2Max : null,
    ...(photos && photos.length > 0 ? { progressPhotos: photos } : {}),
  };
}

/** Maps assigned member row to basic selector option. */
export function mapProgressMemberToWire(row: RawProgressMemberRow): ProgressMemberBasicWireData {
  return { id: row.id, name: row.full_name };
}
