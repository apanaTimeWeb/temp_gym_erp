// RESPONSIBILITY: Parameterized read-only TENANT_DB queries for gym health alerts list and summary KPIs (Rules 7, 39B, 70, 94).
// FLOW: QueryService -> ReadRepository -> TENANT_DB (statement_timeout enforced & reset; read-only join to branches).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type {
  GymHealthAlertRawRow,
  GymHealthAlertsListFilter,
  GymHealthAlertSummaryRawRow,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-types/admin-gyms-health-alerts-monitoring.types';

/** Read-only repository scoping every alert query strictly to verified JWT `gym_id` and active non-deleted rows. */
@Injectable()
export class AdminGymsHealthAlertsMonitoringReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  async findAlerts(filter: GymHealthAlertsListFilter): Promise<{ rows: GymHealthAlertRawRow[]; total: number }> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const clauses: string[] = [
        `a."gym_id" = $1::uuid`,
        `a."deleted_at" IS NULL`,
        `a."status" <> 'RESOLVED'::"gym_health_alert_status_enum"`,
        `b."deleted_at" IS NULL`,
      ];
      const params: unknown[] = [filter.gymId];
      if (filter.branchId) {
        params.push(filter.branchId);
        clauses.push(`a."branch_id" = $${params.length}::uuid`);
      }
      if (filter.severity) {
        params.push(filter.severity);
        clauses.push(`a."severity" = $${params.length}::"gym_health_alert_sev_enum"`);
      }
      if (filter.searchEscaped) {
        params.push(`%${filter.searchEscaped}%`);
        const p = `$${params.length}`;
        clauses.push(`(a."title" ILIKE ${p} ESCAPE '\\' OR a."message" ILIKE ${p} ESCAPE '\\' OR b."name" ILIKE ${p} ESCAPE '\\')`);
      }
      const whereSql = clauses.join(' AND ');
      const countSql = `
        SELECT COUNT(*)::int AS "total"
        FROM "gym_health_alerts" a
        INNER JOIN "branches" b ON b."id" = a."branch_id" AND b."gym_id" = a."gym_id"
        WHERE ${whereSql}
      `;
      const countRows = extractReturningRows<{ total: number }>(await runner.query(countSql, params));
      const total = Number(countRows[0]?.total ?? 0);

      const offset = (filter.page - 1) * filter.limit;
      const listParams = [...params, filter.limit, offset];
      const listSql = `
        SELECT
          a."id", a."gym_id", a."branch_id", b."name" AS "branch_name",
          a."alert_type", a."severity", a."status", a."title", a."message",
          a."metric_label", a."threshold_label", a."action_key",
          a."detected_at", a."resolved_at"
        FROM "gym_health_alerts" a
        INNER JOIN "branches" b ON b."id" = a."branch_id" AND b."gym_id" = a."gym_id"
        WHERE ${whereSql}
        ORDER BY
          CASE a."severity"
            WHEN 'CRITICAL' THEN 1
            WHEN 'WARNING' THEN 2
            ELSE 3
          END ASC,
          a."detected_at" DESC,
          a."id" ASC
        LIMIT $${listParams.length - 1}::int OFFSET $${listParams.length}::int
      `;
      const rows = extractReturningRows<GymHealthAlertRawRow>(await runner.query(listSql, listParams));
      return { rows, total };
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  async fetchSummary(gymId: string, branchId: string | null): Promise<GymHealthAlertSummaryRawRow | undefined> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const clauses: string[] = [
        `a."gym_id" = $1::uuid`,
        `a."deleted_at" IS NULL`,
        `a."status" <> 'RESOLVED'::"gym_health_alert_status_enum"`,
        `b."deleted_at" IS NULL`,
      ];
      const params: unknown[] = [gymId];
      if (branchId) {
        params.push(branchId);
        clauses.push(`a."branch_id" = $${params.length}::uuid`);
      }
      const sql = `
        SELECT
          COUNT(*)::int AS "total_alerts",
          COUNT(*) FILTER (WHERE a."severity" = 'CRITICAL')::int AS "critical_alerts",
          COUNT(*) FILTER (WHERE a."severity" = 'WARNING')::int AS "warning_alerts",
          COUNT(*) FILTER (WHERE a."severity" = 'INFO')::int AS "info_alerts"
        FROM "gym_health_alerts" a
        INNER JOIN "branches" b ON b."id" = a."branch_id" AND b."gym_id" = a."gym_id"
        WHERE ${clauses.join(' AND ')}
      `;
      return extractReturningRows<GymHealthAlertSummaryRawRow>(await runner.query(sql, params))[0];
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }
}
