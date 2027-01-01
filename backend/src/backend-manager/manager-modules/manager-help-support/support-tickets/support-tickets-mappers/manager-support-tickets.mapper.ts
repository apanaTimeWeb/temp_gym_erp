// RESPONSIBILITY: Bidirectional Entity <-> Domain <-> Wire mappers for support-tickets (Rules 34, 89).
// FLOW: ReadRepo -> SupportTicketEntity -> toSupportTicketDomain() -> toSupportTicketWire() -> ApiSuccess<T>.

import type { SupportTicketDomainModel } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-domain/manager-support-tickets.domain';
import type { SupportTicketEntity } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-repositories/support-ticket.entity';
import type {
  RawSupportTicketStatsRow,
  SupportTicketKpisWire,
  SupportTicketWire,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-types/manager-support-tickets.types';

/** Converts persisted TypeORM SupportTicketEntity into pure framework-free domain model. */
export function toSupportTicketDomain(entity: SupportTicketEntity): SupportTicketDomainModel {
  return {
    id: entity.id,
    gymId: entity.gymId,
    branchId: entity.branchId,
    ticketNumber: entity.ticketNumber,
    category: entity.category,
    subject: entity.subject,
    description: entity.body ?? entity.subject,
    priority: entity.priority,
    status: entity.status,
    messages: Array.isArray(entity.messages) ? entity.messages : [],
    createdById: entity.createdById ?? null,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
    resolvedAt: entity.resolvedAt ?? null,
  };
}

function toSafeIso(value: Date | string | null | undefined): string {
  if (!value) return '';
  const dt = value instanceof Date ? value : new Date(value);
  return Number.isNaN(dt.getTime()) ? '' : dt.toISOString();
}

/** Projects SupportTicketDomainModel into wire JSON matching frontend supportTicketSchema 1:1. */
export function toSupportTicketWire(domain: SupportTicketDomainModel): SupportTicketWire {
  return {
    id: domain.id,
    ticketNumber: domain.ticketNumber,
    subject: domain.subject,
    category: domain.category,
    priority: domain.priority,
    status: domain.status,
    createdAt: toSafeIso(domain.createdAt),
    updatedAt: toSafeIso(domain.updatedAt),
    description: domain.description,
    messages: domain.messages,
  };
}

/** Converts raw PostgreSQL KPI aggregate row to typed numeric wire object. */
export function toSupportTicketKpisWire(row: RawSupportTicketStatsRow): SupportTicketKpisWire {
  return {
    totalTickets: Number(row.total_tickets ?? 0),
    openTickets: Number(row.open_tickets ?? 0),
    inProgressTickets: Number(row.in_progress_tickets ?? 0),
    resolvedTickets: Number(row.resolved_tickets ?? 0),
  };
}
