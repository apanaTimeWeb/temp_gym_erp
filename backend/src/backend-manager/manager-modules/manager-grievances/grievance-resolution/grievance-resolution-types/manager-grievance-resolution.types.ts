// RESPONSIBILITY: Central TypeScript contracts for wire payloads, repository filters, raw SQL rows, and audit/event inputs.
// FLOW: Shared strictly within manager-grievances/grievance-resolution (zero sibling imports).

import type {
  GrievanceCategoryFilter,
  GrievanceStatusFilter,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-constants/manager-grievance-resolution.constants';
import type {
  GrievanceCategory,
  GrievanceStatus,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-repositories/grievance.entity';
import type { PaginationMeta } from '@/core/types/pagination.types';

/** Canonical JSON wire shape matching frontend GrievanceTicketSchema 1:1. */
export interface GrievanceTicketWire {
  readonly id: string;
  readonly memberId?: string;
  readonly memberName: string;
  readonly category: GrievanceCategory;
  readonly subject: string;
  readonly issue: string;
  readonly status: GrievanceStatus;
  readonly loggedAt: string;
  readonly resolvedAt?: string;
  readonly resolutionNote?: string;
}

/** KPI summary counters for branch grievance queue. */
export interface GrievanceStatsWire {
  readonly total: number;
  readonly open: number;
  readonly resolving: number;
  readonly investigating: number;
  readonly resolved: number;
  readonly closed: number;
}

/** Delete confirmation wire payload. */
export interface GrievanceDeleteResultWire {
  readonly id: string;
}

/** Controller result unwrapped by ResponseInterceptor into ApiSuccess<GrievanceTicketWire[]> + meta. */
export interface GrievanceListServiceResult {
  readonly data: GrievanceTicketWire[];
  readonly meta: PaginationMeta;
}

/** UTC/tenant-TZ inclusive YYYY-MM-DD bounds. */
export interface GrievanceDateBounds {
  readonly startDate?: string;
  readonly endDate?: string;
}

/** Scoped repository filter input for paginated grievance queue queries. */
export interface GrievanceListFilterInput {
  readonly gymId: string;
  readonly branchId: string;
  readonly search?: string;
  readonly status?: GrievanceStatusFilter;
  readonly category?: GrievanceCategoryFilter;
  readonly startDate?: string;
  readonly endDate?: string;
  readonly sortKey: string;
  readonly sortDir: 'asc' | 'desc';
  readonly page: number;
  readonly limit: number;
  readonly timezone: string;
}

/** Raw SQL row shape for grievance KPI aggregation. */
export interface RawGrievanceStatsRow {
  readonly total: number;
  readonly open_count: number;
  readonly resolving_count: number;
  readonly investigating_count: number;
  readonly resolved_count: number;
  readonly closed_count: number;
}

/** Input contract for transactional events_outbox + redacted audit_logs writes. */
export interface GrievanceAuditEventInput {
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
