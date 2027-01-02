// RESPONSIBILITY: Post-commit cross-DB bridge delivering queued Superadmin broadcasts into TENANT_DB.announcements (Rules 8B, 39B).
// FLOW: SuperadminBroadcastsOrchestratorService (afterCommit) -> BridgeService -> TENANT_DB.announcements.

import { Injectable, Logger } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

/** Delivers platform broadcast campaigns as gym-wide ACTIVE notices inside the target tenant DB. */
@Injectable()
export class SuperadminBroadcastsBridgeService {
  private readonly logger = new Logger(SuperadminBroadcastsBridgeService.name);

  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly tenantDbManager: TenantDataSourceManagerService,
  ) {}

  async publishBroadcastToTenant(input: {
    broadcastId: string;
    gymId: string;
    title: string;
    body: string;
    actorId: string;
  }): Promise<boolean> {
    try {
      const mds = await this.masterDb.getDataSource();
      const gymRows = extractReturningRows<{ db_name: string }>(
        await mds.query(
          `SELECT "db_name" FROM "platform_gyms" WHERE "id" = $1::uuid AND "deleted_at" IS NULL LIMIT 1`,
          [input.gymId],
        ),
      );
      const dbName = gymRows[0]?.db_name;
      if (!dbName) return false;

      const tds = await this.tenantDbManager.getTenantDataSource(dbName);
      const title = input.title.slice(0, 160);
      const dup = extractReturningRows<{ id: string }>(
        await tds.query(
          `SELECT "id" FROM "announcements"
           WHERE "gym_id" = $1::uuid AND "title" = $2 AND "body" = $3 AND "deleted_at" IS NULL LIMIT 1`,
          [input.gymId, title, input.body],
        ),
      );
      if (dup.length > 0) return false;

      await tds.query(
        `INSERT INTO "announcements" (
           "gym_id", "title", "body", "priority", "status", "audience",
           "target_branch_ids", "published_at", "is_pinned", "created_by_user_id", "created_by_name", "created_at", "updated_at"
         ) VALUES (
           $1::uuid, $2, $3, 'HIGH', 'ACTIVE', ARRAY['ALL']::text[],
           ARRAY[]::uuid[], now(), true, $4::uuid, 'Platform Superadmin', now(), now()
         )`,
        [input.gymId, title, input.body, input.actorId],
      );
      return true;
    } catch (error) {
      this.logger.warn(`Failed to deliver broadcast ${input.broadcastId} to gym ${input.gymId}: ${error instanceof Error ? error.message : 'unknown'}`);
      return false;
    }
  }
}
