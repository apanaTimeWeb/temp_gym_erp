// RESPONSIBILITY: Post-commit cross-DB bridge mirroring Manager TENANT_DB support tickets & replies to MASTER_DB.platform_support_tickets (Rules 8B, 39B).
// FLOW: ManagerSupportTicketsOrchestratorService (afterCommit) -> BridgeService -> MASTER_DB.

import { Injectable, Logger } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

const ALLOWED_PRIORITIES = new Set(['LOW', 'MEDIUM', 'HIGH', 'URGENT']);

/** Best-effort post-commit mirror from TENANT_DB.support_tickets to MASTER_DB.platform_support_tickets. */
@Injectable()
export class ManagerSupportTicketsBridgeService {
  private readonly logger = new Logger(ManagerSupportTicketsBridgeService.name);

  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Inserts a mirrored platform_support_tickets row linked by deterministic `[ticketNumber]` subject prefix. */
  async mirrorCreatedTicket(input: {
    gymId: string;
    ticketNumber: string;
    subject: string;
    description: string;
    priority: string;
  }): Promise<void> {
    try {
      const ds = await this.masterDb.getDataSource();
      const pref = `[${input.ticketNumber}]`;
      const existing = extractReturningRows<{ id: string }>(
        await ds.query(
          `SELECT "id" FROM "platform_support_tickets"
           WHERE "gym_id" = $1::uuid AND "subject" LIKE $2 AND "deleted_at" IS NULL LIMIT 1`,
          [input.gymId, `${pref}%`],
        ),
      );
      if (existing.length > 0) return;

      const prio = ALLOWED_PRIORITIES.has(input.priority.toUpperCase()) ? input.priority.toUpperCase() : 'MEDIUM';
      const fullSubject = `${pref} ${input.subject}`.slice(0, 200);
      await ds.query(
        `INSERT INTO "platform_support_tickets" ("gym_id", "subject", "description", "priority", "status", "created_at", "updated_at")
         VALUES ($1::uuid, $2, $3, $4::"plat_tkt_priority_enum", 'OPEN'::"plat_tkt_status_enum", now(), now())`,
        [input.gymId, fullSubject, input.description, prio],
      );
    } catch (error) {
      this.logger.warn(`Failed to mirror created ticket ${input.ticketNumber} to MASTER_DB: ${error instanceof Error ? error.message : 'unknown'}`);
    }
  }

  /** Mirrors a manager reply to MASTER_DB.platform_support_ticket_messages on the linked platform ticket. */
  async mirrorManagerReply(input: {
    gymId: string;
    ticketNumber: string;
    senderId: string;
    senderName: string;
    message: string;
  }): Promise<void> {
    try {
      const ds = await this.masterDb.getDataSource();
      const rows = extractReturningRows<{ id: string }>(
        await ds.query(
          `SELECT "id" FROM "platform_support_tickets"
           WHERE "gym_id" = $1::uuid AND "subject" LIKE $2 AND "deleted_at" IS NULL
           ORDER BY "created_at" DESC LIMIT 1`,
          [input.gymId, `[${input.ticketNumber}]%`],
        ),
      );
      const platformTicketId = rows[0]?.id;
      if (!platformTicketId) return;

      await ds.query(
        `INSERT INTO "platform_support_ticket_messages" ("ticket_id", "sender_id", "sender_name", "sender_role", "content", "is_internal_note", "created_at")
         VALUES ($1::uuid, $2::uuid, $3, 'MANAGER', $4, false, now())`,
        [platformTicketId, input.senderId, input.senderName.slice(0, 120), input.message],
      );
    } catch (error) {
      this.logger.warn(`Failed to mirror reply for ${input.ticketNumber} to MASTER_DB: ${error instanceof Error ? error.message : 'unknown'}`);
    }
  }
}
