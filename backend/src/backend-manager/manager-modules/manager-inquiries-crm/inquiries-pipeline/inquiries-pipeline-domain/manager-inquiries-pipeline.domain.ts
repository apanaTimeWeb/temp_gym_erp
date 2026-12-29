// RESPONSIBILITY: Pure framework-free domain model and business calculations for inquiries-pipeline (Rules 71, 89, 109, 124).
// FLOW: Repositories/Services -> pure domain functions (zero TypeORM/NestJS imports).

import { formatDateInTimezone } from '@/core/utils/date-timezone.utils';

import {
  InquiryBillingCycle,
  InquiryDateRangeFilter,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-constants/manager-inquiries-pipeline.constants';

import type {
  InquiryFollowUpLogEntry,
  InquiryStatus,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-repositories/inquiry.entity';
import type {
  DateRangeBounds,
  RawMembershipPlanRow,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-types/manager-inquiries-pipeline.types';

/** Pure domain model decoupled from ORM entity annotations (Rule 89). */
export interface InquiryDomainModel {
  readonly id: string; readonly gymId: string; readonly branchId: string;
  readonly planId: string | null; readonly convertedMemberId: string | null;
  readonly fullName: string; readonly phone: string; readonly email: string | null;
  readonly interest: string; readonly source: string | null; readonly notes: string | null;
  readonly followUpDate: string | null; readonly followUpLogs: InquiryFollowUpLogEntry[];
  readonly status: InquiryStatus; readonly createdAt: Date; readonly updatedAt: Date;
}

/** Validates that a YYYY-MM-DD string represents a real civil calendar date (rejects e.g. 2026-02-31). */
export function isValidInquiryCivilDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y = 0, m = 0, d = 0] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return !Number.isNaN(dt.getTime()) && dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** Shifts a YYYY-MM-DD calendar date by signed delta days without local timezone drift. */
function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1));
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}

/** Resolves date-range preset or explicit custom bounds strictly inside tenant business timezone (Rules 71, 124). */
export function resolveInquiryDateBounds(
  range: InquiryDateRangeFilter | undefined,
  startDate: string | undefined,
  endDate: string | undefined,
  timezone: string,
  now: Date = new Date(),
): DateRangeBounds {
  if (startDate || endDate) return { startDate, endDate };
  if (!range || range === InquiryDateRangeFilter.ALL) return {};

  const today = formatDateInTimezone(now, timezone);
  const [year = 1970] = today.split('-').map(Number);
  if (range === InquiryDateRangeFilter.TODAY) return { startDate: today, endDate: today };
  if (range === InquiryDateRangeFilter.THIS_WEEK || range === InquiryDateRangeFilter.WEEKLY) return { startDate: shiftIsoDate(today, -6), endDate: today };
  if (range === InquiryDateRangeFilter.THIS_MONTH) return { startDate: `${today.slice(0, 7)}-01`, endDate: today };
  if (range === InquiryDateRangeFilter.LAST_MONTH) {
    const prevEnd = shiftIsoDate(`${today.slice(0, 7)}-01`, -1);
    return { startDate: `${prevEnd.slice(0, 7)}-01`, endDate: prevEnd };
  }
  if (range === InquiryDateRangeFilter.LAST_3_MONTHS) return { startDate: shiftIsoDate(today, -89), endDate: today };
  if (range === InquiryDateRangeFilter.THIS_YEAR) return { startDate: `${String(year).padStart(4, '0')}-01-01`, endDate: `${String(year).padStart(4, '0')}-12-31` };
  return {};
}

/** Calculates subscription end date (YYYY-MM-DD) with end-of-month clamping (zero timezone drift). */
export function calculateSubscriptionExpiryDate(
  joinDate: string,
  billingCycle: InquiryBillingCycle,
  customDays?: number,
): string {
  const [year = 1970, month = 1, day = 1] = joinDate.split('-').map(Number);
  const monthsByCycle: Partial<Record<InquiryBillingCycle, number>> = {
    [InquiryBillingCycle.ONE_MONTH]: 1,
    [InquiryBillingCycle.THREE_MONTHS]: 3,
    [InquiryBillingCycle.SIX_MONTHS]: 6,
    [InquiryBillingCycle.TWELVE_MONTHS]: 12,
  };
  const months = monthsByCycle[billingCycle];
  if (months !== undefined) {
    const targetStart = new Date(Date.UTC(year, month - 1 + months, 1));
    const ty = targetStart.getUTCFullYear();
    const tm = targetStart.getUTCMonth();
    const lastDay = new Date(Date.UTC(ty, tm + 1, 0)).getUTCDate();
    return new Date(Date.UTC(ty, tm, Math.min(day, lastDay))).toISOString().slice(0, 10);
  }
  return shiftIsoDate(joinDate, Math.max(1, Math.trunc(customDays ?? 1)));
}

/** Extracts authoritative integer minor-unit price for the requested billing cycle (Rule 109 zero fallback). */
export function resolvePlanCyclePriceMinor(
  plan: RawMembershipPlanRow,
  billingCycle: InquiryBillingCycle,
): number {
  const map: Record<InquiryBillingCycle, number | string | null> = {
    [InquiryBillingCycle.ONE_MONTH]: plan.price_1_month_minor,
    [InquiryBillingCycle.THREE_MONTHS]: plan.price_3_month_minor,
    [InquiryBillingCycle.SIX_MONTHS]: plan.price_6_month_minor,
    [InquiryBillingCycle.TWELVE_MONTHS]: plan.price_12_month_minor,
    [InquiryBillingCycle.CUSTOM]: plan.price_custom_minor ?? plan.price_minor,
  };
  const raw = map[billingCycle];
  const minor = raw === null ? 0 : Math.trunc(Number(raw));
  return Number.isFinite(minor) && minor > 0 ? minor : 0;
}

/** Checks PostgreSQL unique constraint violation error code `23505`. */
export function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as { code?: unknown; driverError?: { code?: unknown } };
  return candidate.code === '23505' || candidate.driverError?.code === '23505';
}
