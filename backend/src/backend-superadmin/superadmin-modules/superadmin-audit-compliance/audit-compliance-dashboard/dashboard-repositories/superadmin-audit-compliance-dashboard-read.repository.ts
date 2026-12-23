// RESPONSIBILITY: Parameterized read-only MASTER_DB queries powering compliance summary, regional coverage, and document status (Rules 0A.2, 7).
// FLOW: QueryService -> ReadRepository -> 4 independent scoped queries -> raw typed rows (zero raw GST/PII leaked).

import { Injectable } from '@nestjs/common';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import {
  COMPLIANCE_EXPIRY_LOOKAHEAD_DAYS,
  COMPLIANCE_MAX_DOCUMENTS,
  COMPLIANCE_MAX_REGIONS,
  COMPLIANCE_TAX_SETTING_KEY,
} from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/dashboard-constants/superadmin-audit-compliance-dashboard.constants';

import type {
  RawComplianceDocumentRow,
  RawComplianceRegionRow,
  RawComplianceSummaryRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/dashboard-types/superadmin-audit-compliance-dashboard.types';

/** Read repository aggregating live compliance readiness from MASTER_DB without cross-module TS imports. */
@Injectable()
export class SuperadminAuditComplianceDashboardReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Aggregates platform-wide tenant counts, missing GST count, 30-day expiring contracts, and open compliance tasks. */
  async getSummary(): Promise<RawComplianceSummaryRow> {
    const dataSource = await this.masterDb.getDataSource();
    const rows: unknown = await dataSource.query(
      `SELECT
         (SELECT COUNT(*)::int FROM "platform_gyms" WHERE "deleted_at" IS NULL) AS "registered_tenants",
         (SELECT COUNT(*)::int
          FROM "platform_gyms"
          WHERE "deleted_at" IS NULL
            AND NULLIF(BTRIM("gst_number"), '') IS NULL) AS "missing_tax_details",
         (SELECT COUNT(*)::int
          FROM "platform_saas_subscriptions" s
          INNER JOIN "platform_gyms" g ON g."id" = s."gym_id" AND g."deleted_at" IS NULL
          WHERE s."deleted_at" IS NULL
            AND s."status" IN ('TRIAL', 'ACTIVE')
            AND s."expires_at" >= now()
            AND s."expires_at" <= now() + make_interval(days => $1::int)) AS "documents_expiring",
         ((SELECT COUNT(*)::int
           FROM "platform_custom_domains" d
           INNER JOIN "platform_gyms" g ON g."id" = d."gym_id" AND g."deleted_at" IS NULL
           WHERE d."deleted_at" IS NULL
             AND d."status" IN ('PENDING', 'FAILED'))
          +
          (SELECT COUNT(*)::int
           FROM "platform_gyms"
           WHERE "deleted_at" IS NULL
             AND "provisioning_status" IN ('PROVISIONING_FAILED', 'MIGRATION_FAILED', 'SUSPENDED'))
         )::int AS "open_compliance_tasks"`,
      [COMPLIANCE_EXPIRY_LOOKAHEAD_DAYS],
    );
    const first = Array.isArray(rows)
      ? (rows[0] as RawComplianceSummaryRow | undefined)
      : undefined;
    return (
      first ?? {
        registered_tenants: 0,
        missing_tax_details: 0,
        documents_expiring: 0,
        open_compliance_tasks: 0,
      }
    );
  }

  /** Reads configured default tax rate safely from platform_settings (0 when unconfigured or invalid JSON). */
  async getConfiguredTaxRate(): Promise<number> {
    const dataSource = await this.masterDb.getDataSource();
    const rows: unknown = await dataSource.query(
      `SELECT
         CASE
           WHEN ("setting_value_json"->>'taxRate') ~ '^[0-9]+(\\.[0-9]+)?$'
             THEN LEAST(100, ("setting_value_json"->>'taxRate')::numeric)::float8
           ELSE 0
         END AS "tax_rate"
       FROM "platform_settings"
       WHERE "deleted_at" IS NULL
         AND "setting_key" = $1
       ORDER BY "updated_at" DESC
       LIMIT 1`,
      [COMPLIANCE_TAX_SETTING_KEY],
    );
    const first = Array.isArray(rows) ? (rows[0] as { tax_rate?: number } | undefined) : undefined;
    return typeof first?.tax_rate === 'number' && Number.isFinite(first.tax_rate)
      ? first.tax_rate
      : 0;
  }

  /** Groups gyms by state returning disjoint registered (has GST) and missing (no GST) counts. */
  async getRegions(): Promise<RawComplianceRegionRow[]> {
    const dataSource = await this.masterDb.getDataSource();
    const rows: unknown = await dataSource.query(
      `SELECT
         COALESCE(NULLIF(BTRIM(g."state"), ''), 'Unspecified Region') AS "region",
         COUNT(*) FILTER (WHERE NULLIF(BTRIM(g."gst_number"), '') IS NOT NULL)::int AS "registered",
         COUNT(*) FILTER (WHERE NULLIF(BTRIM(g."gst_number"), '') IS NULL)::int AS "missing"
       FROM "platform_gyms" g
       WHERE g."deleted_at" IS NULL
       GROUP BY COALESCE(NULLIF(BTRIM(g."state"), ''), 'Unspecified Region')
       ORDER BY "missing" DESC, "registered" DESC, "region" ASC
       LIMIT $1`,
      [COMPLIANCE_MAX_REGIONS],
    );
    return Array.isArray(rows) ? (rows as RawComplianceRegionRow[]) : [];
  }

  /** Lists expiring subscription contracts first, followed by registered GST certificates (no raw GST numbers). */
  async getDocuments(): Promise<RawComplianceDocumentRow[]> {
    const dataSource = await this.masterDb.getDataSource();
    const rows: unknown = await dataSource.query(
      `SELECT "tenant", "document", "status", "expires"
       FROM (
         SELECT
           g."gym_name" AS "tenant",
           'Subscription Contract' AS "document",
           'EXPIRING' AS "status",
           to_char(s."expires_at" AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS "expires",
           0 AS "sort_rank"
         FROM "platform_saas_subscriptions" s
         INNER JOIN "platform_gyms" g ON g."id" = s."gym_id" AND g."deleted_at" IS NULL
         WHERE s."deleted_at" IS NULL
           AND s."status" IN ('TRIAL', 'ACTIVE')
           AND s."expires_at" >= now()
           AND s."expires_at" <= now() + make_interval(days => $1::int)
         UNION ALL
         SELECT
           g."gym_name" AS "tenant",
           'GST Registration' AS "document",
           'VALID' AS "status",
           NULL::text AS "expires",
           1 AS "sort_rank"
         FROM "platform_gyms" g
         WHERE g."deleted_at" IS NULL
           AND NULLIF(BTRIM(g."gst_number"), '') IS NOT NULL
       ) docs
       ORDER BY docs."sort_rank" ASC, docs."expires" ASC NULLS LAST, docs."tenant" ASC
       LIMIT $2`,
      [COMPLIANCE_EXPIRY_LOOKAHEAD_DAYS, COMPLIANCE_MAX_DOCUMENTS],
    );
    return Array.isArray(rows) ? (rows as RawComplianceDocumentRow[]) : [];
  }
}
