// RESPONSIBILITY: Handles TENANT_DB summary KPI aggregates, tenant timezone lookup, and redacted export audit inserts (Rules 7, 30, 71, 109, 118).
// FLOW: QueryService -> AnalyticsRepo -> TENANT_DB (zero writes to members/sibling business tables).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import {
  MEMBERS_DIR_AUDIT_ENTITY,
  MEMBERS_DIR_EXPORT_AUDIT_ACTION,
  MEMBERS_DIR_LIMITS,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-constants/admin-members-directory.constants';

import type {
  MemberExportAuditInput,
  RawMembersSummaryRow,
  TenantDateBounds,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-types/admin-members-directory.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Focused analytics + timezone + export-audit repository split from row queries (Rule 7). */
@Injectable()
export class AdminMembersDirectoryAnalyticsRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Reads tenant business_timezone from tenant_settings (defaults to Asia/Kolkata if unconfigured). */
  async getTenantTimezone(gymId: string): Promise<string> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const raw: unknown = await runner.query(
        `SELECT "business_timezone"
         FROM "tenant_settings"
         WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL
         ORDER BY "updated_at" DESC
         LIMIT 1`,
        [gymId],
      );
      return (
        extractReturningRows<{ business_timezone: string }>(raw)[0]?.business_timezone ||
        MEMBERS_DIR_LIMITS.DEFAULT_TIMEZONE
      );
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Aggregates live operational member KPIs scoped to gymId (+ optional branchId) with mixed-currency safety. */
  async getSummary(
    gymId: string,
    branchId: string | undefined,
    bounds: TenantDateBounds,
    timezone: string,
  ): Promise<RawMembersSummaryRow> {
    const params: unknown[] = [
      gymId,
      bounds.today,
      bounds.weekEnd,
      bounds.monthStart,
      bounds.monthEnd,
      timezone,
    ];
    let branchSql = '';
    if (branchId) {
      params.push(branchId);
      branchSql = `AND m."branch_id" = $${params.length}::uuid`;
    }

    const sql = `
      WITH scoped AS (
        SELECT m."status", m."cached_due_minor", m."currency", m."joined_date", m."created_at",
               sub."end_date", sub."sub_status"
        FROM "members" m
        INNER JOIN "branches" b
          ON b."id" = m."branch_id" AND b."gym_id" = m."gym_id" AND b."deleted_at" IS NULL
        LEFT JOIN LATERAL (
          SELECT ms."end_date", ms."status" AS "sub_status"
          FROM "member_subscriptions" ms
          WHERE ms."member_id" = m."id" AND ms."gym_id" = m."gym_id"
            AND ms."deleted_at" IS NULL AND ms."status" <> 'CANCELLED'
          ORDER BY (CASE WHEN ms."status" = 'ACTIVE' THEN 0 WHEN ms."status" = 'PENDING' THEN 1 ELSE 2 END) ASC,
                   ms."end_date" DESC, ms."id" DESC
          LIMIT 1
        ) sub ON true
        WHERE m."gym_id" = $1::uuid AND m."deleted_at" IS NULL ${branchSql}
      ),
      cur AS (
        SELECT MIN("currency") AS "primary_currency",
               COUNT(DISTINCT "currency")::int AS "distinct_currencies"
        FROM scoped
      )
      SELECT
        COUNT(*)::int AS "total_members",
        COUNT(*) FILTER (WHERE s."status" = 'ACTIVE')::int AS "active_members",
        COUNT(*) FILTER (WHERE s."status" = 'EXPIRED')::int AS "expired_members",
        COUNT(*) FILTER (WHERE s."cached_due_minor" > 0 OR s."sub_status" = 'PENDING')::int AS "pending_members",
        COUNT(*) FILTER (WHERE s."end_date" >= $2::date AND s."end_date" <= $3::date)::int AS "expiring_this_week",
        COUNT(*) FILTER (WHERE s."end_date" >= $2::date AND s."end_date" <= $5::date)::int AS "expiring_this_month",
        COALESCE(SUM(CASE WHEN s."currency" = cur."primary_currency" THEN s."cached_due_minor"::bigint ELSE 0 END), 0)::bigint AS "total_outstanding_minor",
        COALESCE(MAX(cur."distinct_currencies"), 0)::int AS "distinct_currencies",
        COALESCE(MAX(cur."primary_currency"), 'INR') AS "primary_currency",
        COUNT(*) FILTER (
          WHERE COALESCE(s."joined_date", (s."created_at" AT TIME ZONE $6)::date) >= $4::date
            AND COALESCE(s."joined_date", (s."created_at" AT TIME ZONE $6)::date) <= $5::date
        )::int AS "new_this_month"
      FROM scoped s
      CROSS JOIN cur
    `;

    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_REPORT_MS}`);
      const raw: unknown = await runner.query(sql, params);
      const row = extractReturningRows<RawMembersSummaryRow>(raw)[0];
      return (
        row ?? {
          total_members: 0,
          active_members: 0,
          expired_members: 0,
          pending_members: 0,
          expiring_this_week: 0,
          expiring_this_month: 0,
          total_outstanding_minor: 0,
          distinct_currencies: 0,
          primary_currency: MEMBERS_DIR_LIMITS.DEFAULT_CURRENCY,
          new_this_month: 0,
        }
      );
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Appends an immutable redacted audit row when an admin executes a bulk CSV export. */
  async recordExportAudit(manager: EntityManager, input: MemberExportAuditInput): Promise<void> {
    const auditRow: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: input.gymId,
      branchId: input.branchId,
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: MEMBERS_DIR_EXPORT_AUDIT_ACTION,
      entityType: MEMBERS_DIR_AUDIT_ENTITY,
      entityId: input.branchId ?? input.gymId,
      oldValue: null,
      newValue: {
        rowCount: input.rowCount,
        filters: input.filterSummary,
      } as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(auditRow);
  }
}
