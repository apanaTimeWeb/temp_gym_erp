// RESPONSIBILITY: Central TypeScript contracts for wire payloads, repository filters, raw SQL rows, and audit/event inputs.
// FLOW: Shared strictly within manager-help-support/support-tickets (zero sibling imports).

import type {
  SupportTicketPriorityFilter,
  SupportTicketStatusFilter,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-constants/manager-support-tickets.constants';
import type {
  BranchSupportPriority,
  BranchSupportStatus,
  SupportTicketMessageRecord,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-repositories/support-ticket.entity';
import type { PaginationMeta } from '@/core/types/pagination.types';

/** Canonical JSON wire shape matching frontend supportTicketSchema 1:1. */
export interface SupportTicketWire {
  readonly id: string;
  readonly ticketNumber: string;
  readonly subject: string;
  readonly category: string;
  readonly priority: BranchSupportPriority;
  readonly status: BranchSupportStatus;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly description: string;
  readonly messages: SupportTicketMessageRecord[];
}

/** KPI counters matching frontend supportTicketKPIsSchema 1:1. */
export interface SupportTicketKpisWire {
  readonly totalTickets: number;
  readonly openTickets: number;
  readonly inProgressTickets: number;
  readonly resolvedTickets: number;
}

/** Delete confirmation wire payload. */
export interface SupportTicketDeleteResultWire {
  readonly id: string;
}

/** Controller result unwrapped by ResponseInterceptor into ApiSuccess<SupportTicketWire[]> + meta. */
export interface SupportTicketListServiceResult {
  readonly data: SupportTicketWire[];
  readonly meta: PaginationMeta;
}

/** Scoped repository filter input for paginated support ticket queries. */
export interface SupportTicketListFilterInput {
  readonly gymId: string;
  readonly branchId: string;
  readonly search?: string;
  readonly status?: SupportTicketStatusFilter;
  readonly priority?: SupportTicketPriorityFilter;
  readonly category?: string;
  readonly sortKey: string;
  readonly sortDir: 'asc' | 'desc';
  readonly page: number;
  readonly limit: number;
}

/** Raw SQL row shape for support ticket KPI aggregation. */
export interface RawSupportTicketStatsRow {
  readonly total_tickets: number;
  readonly open_tickets: number;
  readonly in_progress_tickets: number;
  readonly resolved_tickets: number;
}

/** Input contract for transactional events_outbox + redacted audit_logs writes. */
export interface SupportTicketAuditEventInput {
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
