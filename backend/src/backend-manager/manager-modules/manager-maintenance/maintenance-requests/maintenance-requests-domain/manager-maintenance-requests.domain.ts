// RESPONSIBILITY: Pure framework-free domain model and workflow/money helpers for maintenance-requests (Rules 89, 109).
// FLOW: Repositories/Services -> pure domain rules (zero TypeORM/NestJS imports).

import {
  RESOLVABLE_MAINTENANCE_STATUSES,
  TERMINAL_MAINTENANCE_STATUSES,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-constants/manager-maintenance-requests.constants';

import type {
  MaintenancePriority,
  MaintenanceStatus,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-repositories/maintenance-request.entity';

/** Pure domain model decoupled from ORM entity decorators (Rule 89). */
export interface MaintenanceDomainModel {
  readonly id: string;
  readonly gymId: string;
  readonly branchId: string;
  readonly equipmentName: string;
  readonly issueSummary: string;
  readonly priority: MaintenancePriority;
  readonly status: MaintenanceStatus;
  readonly assignedVendor: string | null;
  readonly estimatedCostMinor: number | null;
  readonly currency: string;
  readonly resolvedById: string | null;
  readonly createdAt: Date;
  readonly resolvedAt: Date | null;
  readonly updatedAt: Date;
}

/** Validates that a YYYY-MM-DD string represents a real civil calendar date (rejects e.g. 2026-02-31). */
export function isValidMaintenanceCivilDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y = 0, m = 0, d = 0] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    !Number.isNaN(dt.getTime()) &&
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

/** Returns true strictly when ticket status can transition to RESOLVED. */
export function canResolveMaintenanceStatus(status: MaintenanceStatus): boolean {
  return RESOLVABLE_MAINTENANCE_STATUSES.includes(status);
}

/** Returns true when ticket is in a terminal RESOLVED/COMPLETED/CANCELLED state. */
export function isTerminalMaintenanceStatus(status: MaintenanceStatus): boolean {
  return TERMINAL_MAINTENANCE_STATUSES.includes(status);
}

/** Resolves optional minor-unit cost safely (preserving integer 0 and detecting alias mismatch). */
export function resolveEstimatedCostMinor(
  estimatedCostMinor?: number,
  estimatedCost?: number,
): { conflict: boolean; value: number | undefined } {
  if (estimatedCostMinor !== undefined && estimatedCost !== undefined && estimatedCostMinor !== estimatedCost) {
    return { conflict: true, value: undefined };
  }
  const chosen = estimatedCostMinor !== undefined ? estimatedCostMinor : estimatedCost;
  return { conflict: false, value: chosen };
}
