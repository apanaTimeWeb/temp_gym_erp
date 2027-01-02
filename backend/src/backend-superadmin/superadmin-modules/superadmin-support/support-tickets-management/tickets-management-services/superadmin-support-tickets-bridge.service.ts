// RESPONSIBILITY: Post-commit cross-DB bridge syncing Superadmin public replies & status updates to TENANT_DB.support_tickets (Rules 8B, 39B).
// FLOW: SuperadminSupportTicketsOrchestratorService -> BridgeService -> resolve gym db_name -> TENANT_DB.

import { Injectable, Logger } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type { DataSource } from 'typeorm';

const TICK_PREFIX_RE = /^\[(TICK-[A-Z0-9-]+)\]/i;

function mapStatusToTenant(platformStatus: string): 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED' {
  const s = platformStatus.toUpperCase();
  if (s === 'CLOSED') return 'CLOSED';
  if (s === 'RESOLVED') return 'RESOLVED';
  if (s === 'IN_PROGRESS' || s === 'WAITING') return 'IN_PROGRESS';
  return 'OPEN';
}

/** Syncs public replies and status changes from MASTER_DB back to the gym's TENANT_DB.support_tickets row. */
@Injectable()
export class SuperadminSupportTicketsBridgeService {
  private readonly logger = new Logger(SuperadminSupportTicketsBridgeService.name);

  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly tenantDbManager: TenantDataSourceManagerService,
  ) {}

  private async resolveTenantDs(gymId: string): Promise<DataSource | null> {
    const mds = await this.masterDb.getDataSource();
    const gyms = extractReturningRows<{ db_name: string }>(
      await mds.query(
        `SELECT "db_name" FROM "platform_gyms" WHERE "id" = $1::uuid AND "deleted_at" IS NULL LIMIT 1`,
        [gymId],
      ),
    );
    const dbName = gyms[0]?.db_name;
    if (!dbName) return null;
    return this.tenantDbManager.getTenantDataSource(dbName);
  }

  /** Appends a PUBLIC Superadmin reply (never internal notes) and updates status on TENANT_DB.support_tickets. */
  async syncReplyToTenant(input: {
    gymId: string;
    subject: string;
    replyText: string;
    nextStatus: string;
    isInternalNote: boolean;
  }): Promise<void> {
    if (input.isInternalNote) return; // Never leak internal notes to tenant DB.
    const match = TICK_PREFIX_RE.exec(input.subject);
    if (!match?.[1]) return;
    const ticketNumber = match[1].toUpperCase();
    try {
      const tds = await this.resolveTenantDs(input.gymId);
      if (!tds) return;
      const tenantStatus = mapStatusToTenant(input.nextStatus);
      const entry = {
        id: generateUuidV4(),
        senderRole: 'SUPERADMIN',
        senderName: 'Platform Support',
        message: input.replyText,
        sentAt: new Date().toISOString(),
      };
      await tds.query(
        `UPDATE "support_tickets"
         SET "messages" = COALESCE("messages", '[]'::jsonb) || $3::jsonb,
             "status" = $4::"support_tkt_status_enum",
             "resolved_at" = CASE WHEN $4 IN ('RESOLVED','CLOSED') THEN COALESCE("resolved_at", now()) ELSE "resolved_at" END,
             "updated_at" = now()
         WHERE "gym_id" = $1::uuid AND UPPER("ticket_number") = $2 AND "deleted_at" IS NULL`,
        [input.gymId, ticketNumber, JSON.stringify([entry]), tenantStatus],
      );
    } catch (error) {
      this.logger.warn(`Failed to sync reply for ${ticketNumber} to TENANT_DB: ${error instanceof Error ? error.message : 'unknown'}`);
    }
  }

  /** Syncs status/closure from MASTER_DB back to TENANT_DB.support_tickets. */
  async syncStatusToTenant(input: { gymId: string; subject: string; nextStatus: string }): Promise<void> {
    const match = TICK_PREFIX_RE.exec(input.subject);
    if (!match?.[1]) return;
    const ticketNumber = match[1].toUpperCase();
    try {
      const tds = await this.resolveTenantDs(input.gymId);
      if (!tds) return;
      const tenantStatus = mapStatusToTenant(input.nextStatus);
      await tds.query(
        `UPDATE "support_tickets"
         SET "status" = $3::"support_tkt_status_enum",
             "resolved_at" = CASE WHEN $3 IN ('RESOLVED','CLOSED') THEN COALESCE("resolved_at", now()) ELSE NULL END,
             "updated_at" = now()
         WHERE "gym_id" = $1::uuid AND UPPER("ticket_number") = $2 AND "deleted_at" IS NULL`,
        [input.gymId, ticketNumber, tenantStatus],
      );
    } catch (error) {
      this.logger.warn(`Failed to sync status for ${ticketNumber} to TENANT_DB: ${error instanceof Error ? error.message : 'unknown'}`);
    }
  }
}
