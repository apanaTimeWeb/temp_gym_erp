// RESPONSIBILITY: Strictly gym-scoped read-only MASTER_DB.audit_logs repository (Rules 7, 30, 39B, 70).
// FLOW: QueryService -> ReadRepository -> MasterDataSourceProvider (statement_timeout enforced & reset).

import { Injectable, Optional } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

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

/** Read-only repository merging strictly gym-scoped MASTER_DB and TENANT_DB audit_logs (IMP-0043; zero NULL/platform leak). */
@Injectable()
export class AdminSecurityAuditLogsExplorerReadRepository {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    @Optional() private readonly tenantDbManager?: TenantDataSourceManagerService,
  ) {}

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
    const windowSize = offset + input.limit;

    const queryOne = async (runFn: typeof this.run): Promise<{ rows: AuditLogRawRow[]; total: number }> =>
      runFn(async (q) => {
        const countRow = extractReturningRows<{ total: number }>(
          await q(`SELECT COUNT(*)::int AS "total" FROM "audit_logs" WHERE ${baseWhere}`, filterParams),
        )[0];
        const total = Number(countRow?.total ?? 0);
        if (total === 0) return { rows: [] as AuditLogRawRow[], total: 0 };
        const raw = extractReturningRows<Record<string, unknown>>(
          await q(
            `SELECT ${SELECT_COLS} FROM "audit_logs"
             WHERE ${baseWhere}
             ORDER BY "created_at" DESC, "id" ASC
             LIMIT $8::int`,
            [...filterParams, windowSize],
          ),
        );
        return { rows: raw.map(toRawRow), total };
      });

    const masterRes = await queryOne(this.run.bind(this));
    const tenantRes = this.tenantDbManager
      ? await queryOne(this.runTenant.bind(this))
      : { rows: [] as AuditLogRawRow[], total: 0 };

    const merged = [...masterRes.rows, ...tenantRes.rows].sort((a, b) => {
      if (a.createdAt !== b.createdAt) return b.createdAt.localeCompare(a.createdAt);
      return a.id.localeCompare(b.id);
    });
    return {
      rows: merged.slice(offset, offset + input.limit),
      total: masterRes.total + tenantRes.total,
    };
  }

  async findById(gymId: string, id: string): Promise<AuditLogRawRow | null> {
    const masterRow = await this.run(async (q) => {
      const row = extractReturningRows<Record<string, unknown>>(
        await q(
          `SELECT ${SELECT_COLS} FROM "audit_logs" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid LIMIT 1`,
          [gymId, id],
        ),
      )[0];
      return row ? toRawRow(row) : null;
    });
    if (masterRow || !this.tenantDbManager) return masterRow;
    return this.runTenant(async (q) => {
      const row = extractReturningRows<Record<string, unknown>>(
        await q(
          `SELECT ${SELECT_COLS} FROM "audit_logs" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid LIMIT 1`,
          [gymId, id],
        ),
      )[0];
      return row ? toRawRow(row) : null;
    }).catch(() => null);
  }

  async fetchKpis(gymId: string): Promise<AuditLogKpisView> {
    const kpiQuery = (runFn: typeof this.run): Promise<AuditLogKpisView> =>
      runFn(async (q) => {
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

    const masterK = await kpiQuery(this.run.bind(this));
    if (!this.tenantDbManager) return masterK;
    const tenantK = await kpiQuery(this.runTenant.bind(this)).catch(() => ({
      totalLogs: 0,
      actionsToday: 0,
      uniqueActors: 0,
      criticalEvents: 0,
    }));
    const actors = await this.listActors(gymId);
    return {
      totalLogs: masterK.totalLogs + tenantK.totalLogs,
      actionsToday: masterK.actionsToday + tenantK.actionsToday,
      uniqueActors: actors.length,
      criticalEvents: masterK.criticalEvents + tenantK.criticalEvents,
    };
  }

  async listActors(gymId: string): Promise<string[]> {
    const actorQuery = (runFn: typeof this.run): Promise<string[]> =>
      runFn(async (q) => {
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

    const masterActors = await actorQuery(this.run.bind(this));
    if (!this.tenantDbManager) return masterActors;
    const tenantActors = await actorQuery(this.runTenant.bind(this)).catch(() => [] as string[]);
    return [...new Set([...masterActors, ...tenantActors])].sort().slice(0, AUDIT_LOGS_DEFAULTS.MAX_ACTORS);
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

  private async runTenant<T>(fn: (q: (sql: string, params: unknown[]) => Promise<unknown>) => Promise<T>): Promise<T> {
    const ds = await this.tenantDbManager!.getCurrentTenantDataSource();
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
