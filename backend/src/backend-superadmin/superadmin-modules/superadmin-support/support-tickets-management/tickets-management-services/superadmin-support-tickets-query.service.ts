// RESPONSIBILITY: CQRS read service serving paginated ticket inbox and detail with messages (Rules 75, 94).
// FLOW: QueryController -> SuperadminSupportTicketsQueryService -> ReadRepo -> wire payloads + meta.

import { Injectable } from '@nestjs/common';

import { SUPPORT_TICKET_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-constants/superadmin-support-tickets.constants';
import { buildTicketsPaginationMeta } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-domain/superadmin-support-tickets.domain';
import { SuperadminSupportTicketNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-exceptions/superadmin-support-tickets.exceptions';
import { SuperadminSupportTicketsMapper } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-mappers/superadmin-support-tickets.mapper';
import { SuperadminSupportTicketsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-repositories/superadmin-support-tickets-read.repository';

import type { SuperadminTicketsListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-dto/superadmin-support-tickets.dto';
import type {
  SupportTicketsPaginationMeta,
  SupportTicketWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-types/superadmin-support-tickets.types';

/** Read service for GET /api/v1/superadmin/tickets and GET /api/v1/superadmin/tickets/:id. */
@Injectable()
export class SuperadminSupportTicketsQueryService {
  constructor(private readonly readRepo: SuperadminSupportTicketsReadRepository) {}

  /** Lists paginated support tickets and returns strict meta object. */
  async listTickets(
    query: SuperadminTicketsListQueryDto,
  ): Promise<{ items: SupportTicketWire[]; meta: SupportTicketsPaginationMeta }> {
    const page = query.page ?? 1;
    const limit = Math.min(
      query.limit ?? SUPPORT_TICKET_LIMITS.DEFAULT_PAGE_SIZE,
      SUPPORT_TICKET_LIMITS.MAX_PAGE_SIZE,
    );
    const { items, total } = await this.readRepo.listTickets({
      page,
      limit,
      search: query.search,
      status: query.status,
      priority: query.priority,
    });
    return {
      items: items.map((model) => SuperadminSupportTicketsMapper.toWire(model)),
      meta: buildTicketsPaginationMeta(total, page, limit),
    };
  }

  /** Fetches single ticket detail including chronological message rows (404 if missing). */
  async getTicketById(ticketId: string): Promise<SupportTicketWire> {
    const [ticket, messages] = await Promise.all([
      this.readRepo.findActiveById(ticketId),
      this.readRepo.listMessages(ticketId),
    ]);
    if (!ticket) throw new SuperadminSupportTicketNotFoundException(ticketId);
    return SuperadminSupportTicketsMapper.toWire(ticket, messages);
  }
}
