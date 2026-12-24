// RESPONSIBILITY: Strictly gym-scoped read-only MASTER_DB.audit_logs repository (Rules 7, 30, 39B, 70).
// FLOW: QueryService -> ReadRepository -> MasterDataSourceProvider (statement_timeout enforced & reset).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import {
  AUDIT_LOGS_DEFAULTS,
  AUDIT_LOGS_HIGH_ACTION_PATTERN,
} from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-constants/admin-security-audit-logs-explorer.constants';

import type {
  AuditLogKpisView,
  AuditLogRawRow,
} from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-types/admin-security-audit-logs-explorer.types';

const SELECT_COLS = `
  "id", "created_at", "branch_id", "actor_id", "actor_role",
  "action", "entity_type", "entity_id", "old_value", "new_value",
  "correlation_id", "ip_address"
`;

function toRawRow(r: Record<string, unknown>): AuditLogRawRow {
  return {
    id: String(r['id'] ?? ''),
    createdAt: r['created_at'] instanceof Date ? r['created_at'].toISOString() : String(r['created_at'] ?? ''),
    branchId: r['branch_id'] ? String(r['branch_id']) : null,
    actorId: String(r['actor_id'] ?? ''),
    actorRole: String(r['actor_role'] ?? ''),
    action: String(r['action'] ?? ''),
    entityType: String(r['entity_type'] ?? ''),
    entityId: String(r['entity_id'] ?? ''),
    oldValue: r['old_value'] && typeof r['old_value'] === 'object' ? (r['old_value'] as Record<string, unknown>) : null,
    newValue: r['new_value'] && typeof r['new_value'] === 'object' ? (r['new_value'] as Record<string, unknown>) : null,
    correlationId: r['correlation_id'] ? String(r['correlation_id']) : null,
    ipAddress: r['ip_address'] ? String(r['ip_address']) : null,
  };
}

/** Read-only repository enforcing strict `gym_id = $1::uuid` isolation (zero NULL/platform log exposure). */
@Injectable()
export class AdminSecurityAuditLogsExplorerReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  async fetchPage(input: {
    gymId: string;
    actorPattern?: string;
    actionPattern?: string;
    entityType?: string;
    entityId?: string;
    from?: string;
    to?: string;
    page: number;
    limit: number;
  }): Promise<{ rows: AuditLogRawRow[]; total: number }> {
    const offset = (input.page - 1) * input.limit;
    const baseWhere = `
      "gym_id" = $1::uuid
      AND ($2::text IS NULL OR "actor_id" ILIKE $2 ESCAPE '\\')
      AND ($3::text IS NULL OR "action" ILIKE $3 ESCAPE '\\')
      AND ($4::text IS NULL OR "entity_type" = $4)
      AND ($5::text IS NULL OR "entity_id" = $5)
      AND ($6::date IS NULL OR ("created_at" AT TIME ZONE 'UTC')::date >= $6::date)
      AND ($7::date IS NULL OR ("created_at" AT TIME ZONE 'UTC')::date <= $7::date)
    `;
    const filterParams = [
      input.gymId,
      input.actorPattern ?? null,
      input.actionPattern ?? null,
      input.entityType ?? null,
      input.entityId ?? null,
      input.from ?? null,
      input.to ?? null,
    ];

    return this.run(async (q) => {
      const countRow = extractReturningRows<{ total: number }>(
        await q(`SELECT COUNT(*)::int AS "total" FROM "audit_logs" WHERE ${baseWhere}`, filterParams),
      )[0];
      const total = Number(countRow?.total ?? 0);
      if (total === 0) return { rows: [], total: 0 };

      const raw = extractReturningRows<Record<string, unknown>>(
        await q(
          `SELECT ${SELECT_COLS} FROM "audit_logs"
           WHERE ${baseWhere}
           ORDER BY "created_at" DESC, "id" ASC
           LIMIT $8::int OFFSET $9::int`,
          [...filterParams, input.limit, offset],
        ),
      );
      return { rows: raw.map(toRawRow), total };
    });
  }

  async findById(gymId: string, id: string): Promise<AuditLogRawRow | null> {
    return this.run(async (q) => {
      const row = extractReturningRows<Record<string, unknown>>(
        await q(
          `SELECT ${SELECT_COLS} FROM "audit_logs" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid LIMIT 1`,
          [gymId, id],
        ),
      )[0];
      return row ? toRawRow(row) : null;
    });
  }

  async fetchKpis(gymId: string): Promise<AuditLogKpisView> {
    return this.run(async (q) => {
      const row = extractReturningRows<Record<string, unknown>>(
        await q(
          `SELECT
             COUNT(*)::int AS "total_logs",
             COUNT(*) FILTER (WHERE ("created_at" AT TIME ZONE 'UTC')::date = (NOW() AT TIME ZONE 'UTC')::date)::int AS "actions_today",
             COUNT(DISTINCT "actor_id")::int AS "unique_actors",
             COUNT(*) FILTER (WHERE "action" ~* $2)::int AS "critical_events"
           FROM "audit_logs"
           WHERE "gym_id" = $1::uuid`,
          [gymId, AUDIT_LOGS_HIGH_ACTION_PATTERN],
        ),
      )[0];
      return {
        totalLogs: Number(row?.['total_logs'] ?? 0),
        actionsToday: Number(row?.['actions_today'] ?? 0),
        uniqueActors: Number(row?.['unique_actors'] ?? 0),
        criticalEvents: Number(row?.['critical_events'] ?? 0),
      };
    });
  }

  async listActors(gymId: string): Promise<string[]> {
    return this.run(async (q) => {
      const rows = extractReturningRows<{ actor_id: string }>(
        await q(
          `SELECT DISTINCT "actor_id" FROM "audit_logs"
           WHERE "gym_id" = $1::uuid AND "actor_id" <> ''
           ORDER BY "actor_id" ASC
           LIMIT $2::int`,
          [gymId, AUDIT_LOGS_DEFAULTS.MAX_ACTORS],
        ),
      );
      return rows.map((r) => r.actor_id);
    });
  }

  private async run<T>(fn: (q: (sql: string, params: unknown[]) => Promise<unknown>) => Promise<T>): Promise<T> {
    const ds = await this.masterDb.getDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      return await fn((sql, params) => runner.query(sql, params));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }
}
