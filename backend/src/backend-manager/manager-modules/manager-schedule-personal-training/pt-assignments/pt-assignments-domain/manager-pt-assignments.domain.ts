// RESPONSIBILITY: Pure framework-free domain helpers for PT expiry calculation, workload status & session guards (Rules 34, 95).
// FLOW: Services/Orchestrator -> pure domain helpers (zero NestJS/TypeORM imports).

import { PT_ASSIGNMENT_LIMITS } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-constants/manager-pt-assignments.constants';
import {
  PtAssignmentNotActiveException,
  PtNoSessionsRemainingException,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-exceptions/manager-pt-assignments.exceptions';

/** Computes civil ISO YYYY-MM-DD end date by adding package validityDays to startDate in UTC. */
export function computePackageEndDate(startDateIso: string, validityDays: number): string {
  const base = new Date(`${startDateIso}T00:00:00.000Z`);
  base.setUTCDate(base.getUTCDate() + Math.max(0, validityDays));
  return base.toISOString().slice(0, 10);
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
