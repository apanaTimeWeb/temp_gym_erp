// RESPONSIBILITY: Pure framework-free unit conversions (kg<->g, %<->bps), BMI calculation, date validation, and note digest helper (Rules 56, 71).
// FLOW: Orchestrator / Mapper -> pure domain functions (zero NestJS/TypeORM/HTTP imports).

import { createHash } from 'crypto';

import { TrainerProgressInvalidDateException } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-exceptions/trainer-coaching-individual-progress.exceptions';

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Validates real calendar YYYY-MM-DD strings. */
export function assertValidProgressDate(value: string): void {
  if (!DATE_ONLY_PATTERN.test(value)) throw new TrainerProgressInvalidDateException();
  const parts = value.split('-').map(Number);
  const year = parts[0];
  const month = parts[1];
  const day = parts[2];
  if (year === undefined || month === undefined || day === undefined) {
    throw new TrainerProgressInvalidDateException();
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (dt.getUTCFullYear() !== year || dt.getUTCMonth() !== month - 1 || dt.getUTCDate() !== day) {
    throw new TrainerProgressInvalidDateException();
  }
}

/** Single-conversion boundary: kilograms -> integer grams (> 0). */
export function kgToGrams(weightKg: number): number {
  return Math.max(1, Math.round(weightKg * 1000));
}

/** Single-conversion boundary: integer grams -> kilograms rounded to 2 decimals. */
export function gramsToKg(weightGrams: number | null): number {
  if (weightGrams === null || !Number.isFinite(weightGrams)) return 0;
  return Math.round((weightGrams / 1000) * 100) / 100;
}

/** Single-conversion boundary: body fat percent -> integer basis points (0..10000). */
export function percentToBps(percent: number | null | undefined): number | null {
  if (percent === undefined || percent === null) return null;
  return Math.min(10000, Math.max(0, Math.round(percent * 100)));
}

/** Single-conversion boundary: integer basis points -> percent rounded to 2 decimals. */
export function bpsToPercent(bps: number | null): number | null {
  if (bps === null || !Number.isFinite(bps)) return null;
  return Math.round((bps / 100) * 100) / 100;
}

/** Computes authoritative BMI rounded to 2 decimal places. */
export function calculateBmi(weightKg: number, heightCm: number): number {
  if (!Number.isFinite(weightKg) || !Number.isFinite(heightCm) || heightCm <= 0) return 0;
  const heightM = heightCm / 100;
  return Math.round((weightKg / (heightM * heightM)) * 100) / 100;
}

/** Produces SHA-256 digest so raw medical notes never enter idempotency_keys payloads. */
export function digestSensitiveNotes(notes: string | null | undefined): string | null {
  if (!notes || notes.length === 0) return null;
  return createHash('sha256').update(notes).digest('hex');
}

/** Rounds delta values safely to 2 decimal places. */
export function roundDelta(next: number, prev: number): number {
  return Math.round((next - prev) * 100) / 100;
}
