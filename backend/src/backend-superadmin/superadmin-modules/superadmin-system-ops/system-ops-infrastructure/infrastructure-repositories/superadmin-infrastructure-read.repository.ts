// RESPONSIBILITY: Parameterized read-only MASTER_DB queries for infrastructure health probes and failed outbox incidents (Rules 0A.2, 17, 75).
// FLOW: QueryService -> SuperadminInfrastructureReadRepository -> MASTER_DB.

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { INFRASTRUCTURE_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-constants/superadmin-infrastructure.constants';

import type { RawFailedOutboxRow } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-types/superadmin-infrastructure.types';

/** Read-only repository probing live PostgreSQL health and recent FAILED outbox incidents. */
@Injectable()
export class SuperadminInfrastructureReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Executes lightweight SELECT 1 probe returning true when MASTER_DB answers. */
  async pingMasterDatabase(): Promise<boolean> {
    try {
      const ds = await this.masterDb.getDataSource();
      await ds.query('SELECT 1 AS "ok"');
      return true;
    } catch {
      return false;
    }
  }

  /** Reads recent FAILED events_outbox entries (never leaks raw last_error stacks/secrets). */
  async listRecentFailedOutboxEvents(): Promise<RawFailedOutboxRow[]> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT "event_name", "occurred_at", "status"
       FROM "events_outbox"
       WHERE "status" = 'FAILED'::events_outbox_status_enum
         AND "occurred_at" >= now() - ($1::int * interval '1 hour')
       ORDER BY "occurred_at" DESC
       LIMIT $2::int`,
      [INFRASTRUCTURE_LIMITS.INCIDENT_WINDOW_HOURS, INFRASTRUCTURE_LIMITS.MAX_INCIDENT_ROWS],
    );
    return extractReturningRows<RawFailedOutboxRow>(raw);
  }
}
