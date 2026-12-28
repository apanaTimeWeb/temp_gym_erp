// RESPONSIBILITY: Central TypeScript contracts for wire payloads, repository filters, raw SQL rows, and audit/event inputs.
// FLOW: Shared strictly within manager-maintenance/maintenance-requests (zero sibling imports).

import type {
  MaintenancePriorityFilter,
  MaintenanceStatusFilter,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-constants/manager-maintenance-requests.constants';
import type {
  MaintenancePriority,
  MaintenanceStatus,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-repositories/maintenance-request.entity';
import type { PaginationMeta } from '@/core/types/pagination.types';

/** Canonical JSON wire shape matching frontend MaintenanceTicketSchema + explicit Rule 109 minor-unit metadata. */
export interface MaintenanceTicketWire {
  readonly id: string;
  readonly title: string;
  readonly equipment: string;
  readonly status: MaintenanceStatus;
  readonly priority: MaintenancePriority;
  readonly assignedVendor?: string;
  readonly estimatedCost?: number;
  readonly estimatedCostMinor?: number;
  readonly currency: string;
  readonly reportedAt: string;
  readonly resolvedAt?: string;
}

/** KPI summary counters for branch maintenance queue (including integer minor-unit open estimated cost). */
export interface MaintenanceStatsWire {
  readonly total: number;
  readonly open: number;
  readonly inProgress: number;
  readonly resolved: number;
  readonly completed: number;
  readonly cancelled: number;
  readonly openEstimatedCostMinor: number;
  readonly currency: string;
}

/** Delete confirmation wire payload. */
export interface MaintenanceDeleteResultWire {
  readonly id: string;
}

/** Controller result unwrapped by ResponseInterceptor into ApiSuccess<MaintenanceTicketWire[]> + meta. */
export interface MaintenanceListServiceResult {
  readonly data: MaintenanceTicketWire[];
  readonly meta: PaginationMeta;
}

/** Scoped repository filter input for paginated maintenance queue queries. */
export interface MaintenanceListFilterInput {
  readonly gymId: string;
  readonly branchId: string;
  readonly search?: string;
  readonly status?: MaintenanceStatusFilter;
  readonly priority?: MaintenancePriorityFilter;
  readonly startDate?: string;
  readonly endDate?: string;
  readonly sortKey: string;
  readonly sortDir: 'asc' | 'desc';
  readonly page: number;
  readonly limit: number;
  readonly timezone: string;
}

/** Raw SQL row shape for maintenance KPI aggregation. */
export interface RawMaintenanceStatsRow {
  readonly total: number;
  readonly open_count: number;
  readonly in_progress_count: number;
  readonly resolved_count: number;
  readonly completed_count: number;
  readonly cancelled_count: number;
  readonly open_estimated_cost_minor: string | number;
}

/** Input contract for transactional events_outbox + redacted audit_logs writes. */
export interface MaintenanceAuditEventInput {
  readonly eventName: string;
  readonly gymId: string;
  readonly branchId: string;
  readonly aggregateId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly correlationId: string;
  readonly oldValue: Record<string, unknown> | null;
  readonly newValue: Record<string, unknown> | null;
  readonly eventPayload: Record<string, unknown>;
}
