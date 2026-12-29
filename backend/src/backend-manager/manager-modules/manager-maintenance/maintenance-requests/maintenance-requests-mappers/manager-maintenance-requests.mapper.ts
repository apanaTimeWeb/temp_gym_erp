// RESPONSIBILITY: Bidirectional Entity <-> Domain <-> Wire mappers for maintenance-requests (Rules 34, 89, 109).
// FLOW: ReadRepo -> MaintenanceRequestEntity -> toMaintenanceDomain() -> toMaintenanceWire() -> ApiSuccess<T>.

import { MAINTENANCE_LIMITS } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-constants/manager-maintenance-requests.constants';

import type { MaintenanceDomainModel } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-domain/manager-maintenance-requests.domain';
import type { MaintenanceRequestEntity } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-repositories/maintenance-request.entity';
import type {
  MaintenanceStatsWire,
  MaintenanceTicketWire,
  RawMaintenanceStatsRow,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-types/manager-maintenance-requests.types';

/** Converts persisted TypeORM MaintenanceRequestEntity into pure framework-free domain model. */
export function toMaintenanceDomain(entity: MaintenanceRequestEntity): MaintenanceDomainModel {
  const parsedCost =
    entity.estimatedCostMinor === null || entity.estimatedCostMinor === undefined
      ? null
      : Math.trunc(Number(entity.estimatedCostMinor));
  return {
    id: entity.id,
    gymId: entity.gymId,
    branchId: entity.branchId,
    equipmentName: entity.equipmentName,
    issueSummary: entity.issueSummary,
    priority: entity.priority,
    status: entity.status,
    assignedVendor: entity.assignedVendor ?? null,
    estimatedCostMinor: parsedCost !== null && Number.isFinite(parsedCost) ? parsedCost : null,
    currency: (entity.currency || MAINTENANCE_LIMITS.DEFAULT_CURRENCY).trim(),
    resolvedById: entity.resolvedById ?? null,
    createdAt: entity.createdAt,
    resolvedAt: entity.resolvedAt ?? null,
    updatedAt: entity.updatedAt,
  };
}

function toSafeIso(value: Date | string | null | undefined): string {
  if (!value) return '';
  const dt = value instanceof Date ? value : new Date(value);
  return Number.isNaN(dt.getTime()) ? '' : dt.toISOString();
}

/** Projects MaintenanceDomainModel into wire JSON preserving integer 0 cost and minor-unit fidelity. */
export function toMaintenanceWire(domain: MaintenanceDomainModel): MaintenanceTicketWire {
  const hasCost = domain.estimatedCostMinor !== null;
  const resolvedIso = toSafeIso(domain.resolvedAt);
  return {
    id: domain.id,
    title: domain.issueSummary,
    equipment: domain.equipmentName,
    status: domain.status,
    priority: domain.priority,
    ...(domain.assignedVendor ? { assignedVendor: domain.assignedVendor } : {}),
    ...(hasCost ? { estimatedCost: domain.estimatedCostMinor!, estimatedCostMinor: domain.estimatedCostMinor! } : {}),
    currency: domain.currency,
    reportedAt: toSafeIso(domain.createdAt),
    ...(resolvedIso ? { resolvedAt: resolvedIso } : {}),
  };
}

/** Converts raw PostgreSQL KPI aggregate row to typed numeric wire object (minor units preserved as integer). */
export function toMaintenanceStatsWire(row: RawMaintenanceStatsRow): MaintenanceStatsWire {
  return {
    total: Number(row.total ?? 0),
    open: Number(row.open_count ?? 0),
    inProgress: Number(row.in_progress_count ?? 0),
    resolved: Number(row.resolved_count ?? 0),
    completed: Number(row.completed_count ?? 0),
    cancelled: Number(row.cancelled_count ?? 0),
    openEstimatedCostMinor: Math.trunc(Number(row.open_estimated_cost_minor ?? 0)),
    currency: MAINTENANCE_LIMITS.DEFAULT_CURRENCY,
  };
}
