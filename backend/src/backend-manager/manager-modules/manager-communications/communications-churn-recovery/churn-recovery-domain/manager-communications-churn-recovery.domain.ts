// RESPONSIBILITY: Pure business rules, enum translators, date math, and filter normalizers with ZERO ORM imports (Rules 34, 71, 95).
// FLOW: DTOs/Mappers/Services -> pure domain helpers.

import type {
  ChurnReasonWire,
  WinBackChannelWire,
  WinBackStatusWire,
  WinBackTierWire,
} from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-types/manager-communications-churn-recovery.types';

const MS_PER_DAY = 86_400_000;

/** Canonical Rule 95 DB enum literals mirroring win_back_channel_enum / tier / status without importing TypeORM entities. */
export type WinBackChannelCode = 'WHATSAPP' | 'EMAIL';
export type WinBackTierCode = 'SEVEN_DAYS' | 'THIRTY_DAYS' | 'NINETY_DAYS' | 'CUSTOM';
export type WinBackStatusCode = 'SENT' | 'PARTIAL' | 'FAILED' | 'SCHEDULED';

/** Maps lowercase frontend channel wire value to Rule 95 DB enum literal. */
export function toWinBackChannelCode(channel: WinBackChannelWire): WinBackChannelCode {
  return channel === 'email' ? 'EMAIL' : 'WHATSAPP';
}

/** Maps Rule 95 DB channel literal to frontend wire value. */
export function toWinBackChannelWire(channel: WinBackChannelCode): WinBackChannelWire {
  return channel === 'EMAIL' ? 'email' : 'whatsapp';
}

/** Maps frontend win-back tier wire value to Rule 95 DB enum literal. */
export function toWinBackTierCode(tier: WinBackTierWire): WinBackTierCode {
  if (tier === '7_days') return 'SEVEN_DAYS';
  if (tier === '30_days') return 'THIRTY_DAYS';
  if (tier === '90_days') return 'NINETY_DAYS';
  return 'CUSTOM';
}

/** Maps Rule 95 DB outreach status literal to frontend wire value. */
export function toWinBackStatusWire(status: WinBackStatusCode): WinBackStatusWire {
  if (status === 'SENT') return 'sent';
  if (status === 'PARTIAL') return 'partial';
  if (status === 'FAILED') return 'failed';
  return 'scheduled';
}

/** Normalizes empty or 'all' churn reason query parameter to undefined. */
export function normalizeReasonFilter(value: unknown): ChurnReasonWire | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim().toLowerCase();
  if (!trimmed || trimmed === 'all') return undefined;
  return trimmed as ChurnReasonWire;
}

/** Normalizes optional trimmed string query param, converting blank strings to undefined. */
export function normalizeOptionalSearch(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

/** Computes non-negative whole calendar days between YYYY-MM-DD exitDate and tenant local todayDate. */
export function computeDaysSinceExit(exitDate: string, todayDate: string): number {
  const exitMs = Date.parse(`${exitDate.slice(0, 10)}T00:00:00Z`);
  const todayMs = Date.parse(`${todayDate.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(exitMs) || Number.isNaN(todayMs)) return 0;
  return Math.max(0, Math.floor((todayMs - exitMs) / MS_PER_DAY));
}

/** Computes rounded 1-decimal recovery percentage clamped strictly to [0, 100]. */
export function computeRecoveryRate(recoveredCount: number, totalChurned: number): number {
  if (totalChurned <= 0 || recoveredCount <= 0) return 0;
  const raw = (recoveredCount / totalChurned) * 100;
  return Math.min(100, Math.round(raw * 10) / 10);
}

/** Computes non-negative rounded integer mean of days since exit. */
export function computeAverageDays(daysList: readonly number[]): number {
  if (daysList.length === 0) return 0;
  const sum = daysList.reduce((acc, value) => acc + Math.max(0, value), 0);
  return Math.max(0, Math.round(sum / daysList.length));
}

/** Detects PostgreSQL unique constraint violation (SQLSTATE 23505) safely. */
export function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const record = error as { code?: unknown; driverError?: { code?: unknown } };
  return record.code === '23505' || record.driverError?.code === '23505';
}
