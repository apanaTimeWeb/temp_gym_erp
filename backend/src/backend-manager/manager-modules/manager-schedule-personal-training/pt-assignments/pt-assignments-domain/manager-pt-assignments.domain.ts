// RESPONSIBILITY: Pure framework-free domain helpers for PT expiry, civil date validation, ILIKE escaping & session guards (Rules 34, 89, 95).
// FLOW: Services/Orchestrator/ReadRepo -> pure domain helpers (zero NestJS/TypeORM imports).

import { PT_ASSIGNMENT_LIMITS } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-constants/manager-pt-assignments.constants';
import {
  PtAssignmentNotActiveException,
  PtInvalidIdException,
  PtNoSessionsRemainingException,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-exceptions/manager-pt-assignments.exceptions';

/** Validates strict YYYY-MM-DD civil calendar date (rejects impossible dates like 2026-02-31). */
export function isValidPtCivilDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  if (!y || !m || !d) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** Computes civil ISO YYYY-MM-DD end date by adding package validityDays to a validated startDate in UTC. */
export function computePackageEndDate(startDateIso: string, validityDays: number): string {
  if (!isValidPtCivilDate(startDateIso)) throw new PtInvalidIdException();
  const base = new Date(`${startDateIso}T00:00:00.000Z`);
  base.setUTCDate(base.getUTCDate() + Math.max(0, validityDays));
  return base.toISOString().slice(0, 10);
}

/** Escapes PostgreSQL LIKE/ILIKE wildcards (\\, %, _) to prevent wildcard injection. */
export function escapePtLikePattern(raw: string): string {
  return raw.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_');
}

/** Classifies trainer availability strictly against the configured active-client threshold. */
export function resolveTrainerAvailability(activeClients: number): 'Available' | 'Fully Booked' {
  return activeClients >= PT_ASSIGNMENT_LIMITS.FULLY_BOOKED_CLIENT_THRESHOLD
    ? 'Fully Booked'
    : 'Available';
}

/** Enforces session-completion invariants before issuing an atomic conditional UPDATE. */
export function assertCanCompletePtSession(status: string, remainingSessions: number): void {
  if (status !== 'ACTIVE') {
    throw new PtAssignmentNotActiveException();
  }
  if (remainingSessions <= 0) {
    throw new PtNoSessionsRemainingException();
  }
}
