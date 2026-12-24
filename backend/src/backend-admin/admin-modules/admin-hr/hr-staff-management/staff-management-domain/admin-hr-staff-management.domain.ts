// RESPONSIBILITY: Pure domain helpers for employee code generation, status transitions, and safe serialization (zero ORM deps).
// FLOW: Orchestrator/Mapper -> domain helpers -> deterministic normalized values.

import { randomBytes } from 'node:crypto';

import {
  StaffStatus,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-repositories/staff.entity';

/** Generates a collision-resistant human-readable employee code when omitted on create. */
export function generateEmployeeCode(): string {
  return `EMP-${randomBytes(3).toString('hex').toUpperCase()}`;
}

/** Resolves next employment status when toggling `isActive`, preserving ON_LEAVE when untouched. */
export function resolveNextStaffStatus(
  current: StaffStatus,
  isActive: boolean | undefined,
): StaffStatus {
  if (isActive === undefined) {
    return current;
  }
  return isActive ? StaffStatus.ACTIVE : StaffStatus.INACTIVE;
}

/** Maps a PostgreSQL date or Date object cleanly into a YYYY-MM-DD civil date string. */
export function formatCivilDate(value: Date | string | null | undefined): string {
  if (!value) {
    return '';
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? '' : value.toISOString().slice(0, 10);
  }
  return value.length >= 10 ? value.slice(0, 10) : value;
}

/** Normalizes certifications JSONB safely into a deduplicated trimmed string array. */
export function normalizeCertifications(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const unique = new Set<string>();
  for (const item of value) {
    if (typeof item === 'string') {
      const cleaned = item.trim();
      if (cleaned.length > 0 && cleaned.length <= 100) {
        unique.add(cleaned);
      }
    }
  }
  return Array.from(unique).slice(0, 30);
}
