// RESPONSIBILITY: Parameterized TENANT_DB read queries for support tickets list, detail, and KPI stats (Rules 7, 70, 92).
// FLOW: QueryService/Orchestrator -> ReadRepo -> TENANT_DB (strictly gym_id + branch_id scoped).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import {
  SUPPORT_TICKET_SORT_COLUMN_MAP,
  SupportTicketPriorityFilter,
  SupportTicketStatusFilter,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-constants/manager-support-tickets.constants';
import { SupportTicketEntity } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-repositories/support-ticket.entity';

import type {
  RawSupportTicketStatsRow,
  SupportTicketListFilterInput,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-types/manager-support-tickets.types';
import type { DataSource, EntityManager, QueryRunner } from 'typeorm';

/** Escapes PostgreSQL ILIKE wildcard metacharacters (`\`, `%`, `_`). */
function escapeIlikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, '\\$&');
}

/** Read-only repository enforcing dual-layer gym_id + branch_id isolation and statement_timeout reset. */
@Injectable()
export class ManagerSupportTicketsReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  private async withRunner<T>(work: (runner: QueryRunner, ds: DataSource) => Promise<T>): Promise<T> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      return await work(runner, ds);
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Queries paginated, filtered, and allowlist-sorted support tickets scoped to (gymId, branchId). */
  async findPaginated(input: SupportTicketListFilterInput): Promise<{ entities: SupportTicketEntity[]; total: number }> {
    const params: unknown[] = [input.gymId, input.branchId];
    const where: string[] = ['s."gym_id" = $1::uuid', 's."branch_id" = $2::uuid', 's."deleted_at" IS NULL'];

    if (input.search) {
      params.push(`%${escapeIlikePattern(input.search)}%`);
      const idx = params.length;
      where.push(`(s."ticket_number" ILIKE $${idx} ESCAPE '\\' OR s."subject" ILIKE $${idx} ESCAPE '\\' OR COALESCE(s."body", '') ILIKE $${idx} ESCAPE '\\' OR s."category" ILIKE $${idx} ESCAPE '\\')`);
    }
    if (input.status && input.status !== SupportTicketStatusFilter.ALL) {
      params.push(input.status);
      where.push(`s."status" = $${params.length}::"support_tkt_status_enum"`);
    }
    if (input.priority && input.priority !== SupportTicketPriorityFilter.ALL) {
      params.push(input.priority);
      where.push(`s."priority" = $${params.length}::"support_tkt_priority_enum"`);
    }
    if (input.category && input.category !== 'ALL') {
      params.push(input.category);
      where.push(`s."category" = $${params.length}`);
    }

    const whereSql = where.join(' AND ');
    const orderCol = SUPPORT_TICKET_SORT_COLUMN_MAP[input.sortKey] ?? 's."updated_at"';
    const orderDir = input.sortDir === 'asc' ? 'ASC' : 'DESC';

    return this.withRunner(async (runner, ds) => {
      const countRows = extractReturningRows<{ total: number }>(
        await runner.query(`SELECT COUNT(*)::int AS "total" FROM "support_tickets" s WHERE ${whereSql}`, params),
      );
      const total = Number(countRows[0]?.total ?? 0);
      if (total === 0) return { entities: [], total: 0 };

      const listParams = [...params, input.limit, (input.page - 1) * input.limit];
      const idRows = extractReturningRows<{ id: string }>(
        await runner.query(
          `SELECT s."id" FROM "support_tickets" s WHERE ${whereSql} ORDER BY ${orderCol} ${orderDir}, s."id" ASC LIMIT $${listParams.length - 1}::int OFFSET $${listParams.length}::int`,
          listParams,
        ),
      );
      const ids = idRows.map((r) => r.id);
      if (ids.length === 0) return { entities: [], total };

      const entities = await ds
        .getRepository(SupportTicketEntity)
        .createQueryBuilder('s')
        .where('s.gymId = :gymId', { gymId: input.gymId })
        .andWhere('s.branchId = :branchId', { branchId: input.branchId })
        .andWhere('s.deletedAt IS NULL')
        .andWhere('s.id IN (:...ids)', { ids })
        .getMany();
      const orderMap = new Map(ids.map((id, pos) => [id, pos]));
      entities.sort((a, b) => (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0));
      return { entities, total };
    });
  }

  /** Fetches one non-deleted support ticket strictly scoped to (gymId, branchId). */
  async findById(
    gymId: string,
    branchId: string,
    id: string,
    manager?: EntityManager,
  ): Promise<SupportTicketEntity | null> {
    if (manager) return manager.getRepository(SupportTicketEntity).findOne({ where: { id, gymId, branchId } });
    return this.withRunner(async (runner) =>
      runner.manager.getRepository(SupportTicketEntity).findOne({ where: { id, gymId, branchId } }),
    );
  }

  /** Aggregates queue KPI counts scoped strictly to (gymId, branchId). */
  async getStats(gymId: string, branchId: string): Promise<RawSupportTicketStatsRow> {
    const sql = `
      SELECT
        COUNT(*)::int AS "total_tickets",
        COUNT(*) FILTER (WHERE "status" = 'OPEN'::"support_tkt_status_enum")::int AS "open_tickets",
        COUNT(*) FILTER (WHERE "status" = 'IN_PROGRESS'::"support_tkt_status_enum")::int AS "in_progress_tickets",
        COUNT(*) FILTER (WHERE "status" = 'RESOLVED'::"support_tkt_status_enum")::int AS "resolved_tickets"
      FROM "support_tickets"
      WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "deleted_at" IS NULL`;

    return this.withRunner(async (runner) => {
      const rows = extractReturningRows<RawSupportTicketStatsRow>(await runner.query(sql, [gymId, branchId]));
      return rows[0] ?? { total_tickets: 0, open_tickets: 0, in_progress_tickets: 0, resolved_tickets: 0 };
    });
  }
}
