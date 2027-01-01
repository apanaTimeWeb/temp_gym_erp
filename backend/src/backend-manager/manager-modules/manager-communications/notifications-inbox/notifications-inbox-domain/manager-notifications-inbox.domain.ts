// RESPONSIBILITY: Pure severity-to-priority translators and filter normalizers with ZERO ORM imports (Rules 34, 95).
// FLOW: DTOs/Mappers/Repositories -> pure domain helpers.

import type {
  NotifPriorityWire,
  NotifStatusWire,
  NotifTypeWire,
} from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-types/manager-notifications-inbox.types';

/** Maps DB severity (INFO|WARNING|CRITICAL) to frontend priority (LOW|MEDIUM|HIGH). */
export function severityToPriority(severity: string): NotifPriorityWire {
  const upper = severity.toUpperCase();
  if (upper === 'CRITICAL') return 'HIGH';
  if (upper === 'WARNING') return 'MEDIUM';
  return 'LOW';
}

/** Maps frontend priority filter (HIGH|MEDIUM|LOW) to DB severity column literal. */
export function priorityToSeverity(priority: NotifPriorityWire): 'CRITICAL' | 'WARNING' | 'INFO' {
  if (priority === 'HIGH') return 'CRITICAL';
  if (priority === 'MEDIUM') return 'WARNING';
  return 'INFO';
}

/** Normalizes optional trimmed search string, converting blanks to undefined. */
export function normalizeNotifSearch(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

/** Normalizes uppercase enum filter param, converting blank or 'ALL' to undefined. */
export function normalizeUpperAllFilter<T extends string>(value: unknown): T | undefined {
  if (typeof value !== 'string') return undefined;
  const upper = value.trim().toUpperCase();
  if (!upper || upper === 'ALL') return undefined;
  return upper as T;
}

/** Typed alias helpers for DTO @Transform readability. */
export const normalizeNotifTypeFilter = (value: unknown): NotifTypeWire | undefined =>
  normalizeUpperAllFilter<NotifTypeWire>(value);
export const normalizeNotifPriorityFilter = (value: unknown): NotifPriorityWire | undefined =>
  normalizeUpperAllFilter<NotifPriorityWire>(value);
export const normalizeNotifStatusFilter = (value: unknown): NotifStatusWire | undefined =>
  normalizeUpperAllFilter<NotifStatusWire>(value);

/** Safely parses SQL numeric/bigint strings into non-negative integers. */
export function toNonNegativeInt(value: number | string | null | undefined): number {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) && parsed > 0 ? Math.trunc(parsed) : 0;
}
