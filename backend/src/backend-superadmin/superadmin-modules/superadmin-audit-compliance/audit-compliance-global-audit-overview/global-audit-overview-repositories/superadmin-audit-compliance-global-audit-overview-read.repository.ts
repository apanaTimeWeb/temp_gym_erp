// RESPONSIBILITY: Parameterized read-only SQL queries over immutable MASTER_DB.audit_logs (Rules 0A.2, 7, 30, 58).
// FLOW: QueryService -> ReadRepository -> CTE computing severity/actorType consistently -> count + page rows.

import { Injectable } from '@nestjs/common';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import type {
  GlobalAuditFilter,
  RawGlobalAuditRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-types/superadmin-audit-compliance-global-audit-overview.types';

function escapeLikePattern(raw: string): string {
  return raw.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
}

/** Shared immutable CTE deriving actorType & severity consistently for COUNT and SELECT (zero deleted_at on audit_logs). */
const ENRICHED_AUDIT_CTE = `
WITH enriched AS (
  SELECT
    a."id",
    a."created_at",
    a."actor_id",
    u."full_name" AS "actor_name",
    a."actor_role",
    a."gym_id",
    g."gym_name",
    a."action",
    a."entity_type",
    a."entity_id",
    a."ip_address",
    a."correlation_id",
    CASE
      WHEN UPPER(BTRIM(a."actor_role")) = 'SUPERADMIN' THEN 'SUPERADMIN'
      WHEN UPPER(BTRIM(a."actor_role")) = 'SYSTEM' OR NULLIF(BTRIM(a."actor_role"), '') IS NULL THEN 'SYSTEM'
      ELSE 'TENANT'
    END AS "derived_actor_type",
    CASE
      WHEN UPPER(COALESCE(a."new_value"->>'severity', '')) IN ('INFO', 'WARNING', 'CRITICAL')
        THEN UPPER(a."new_value"->>'severity')
      WHEN a."action" ~* '(FAILED|REVOKE|DELETE|SUSPEND|BREACH|LOCKOUT|REJECT|PURGE|IMPERSONAT|REUSE|TERMINAT)'
        THEN 'CRITICAL'
      WHEN a."action" ~* '(FAIL|WARN|DISABLE|EXPIRE|PAST_DUE|OVERDUE|DENIED|RESET)'
        THEN 'WARNING'
      ELSE 'INFO'
    END AS "derived_severity"
  FROM "audit_logs" a
  LEFT JOIN "users" u ON u."id"::text = a."actor_id" AND u."deleted_at" IS NULL
  LEFT JOIN "platform_gyms" g ON g."id" = a."gym_id"
)`;

function buildFilterClauses(filter: GlobalAuditFilter): {
  whereSql: string;
  params: unknown[];
} {
  const params: unknown[] = [];
  const clauses: string[] = [];

  if (filter.search) {
    params.push(`%${escapeLikePattern(filter.search)}%`);
    const idx = params.length;
    clauses.push(
      `(e."action" ILIKE $${idx} ESCAPE '\\' OR COALESCE(e."actor_name", e."actor_id") ILIKE $${idx} ESCAPE '\\' OR e."entity_type" ILIKE $${idx} ESCAPE '\\' OR e."entity_id" ILIKE $${idx} ESCAPE '\\' OR COALESCE(e."gym_name", '') ILIKE $${idx} ESCAPE '\\')`,
    );
  }
  if (filter.severity !== 'ALL') {
    params.push(filter.severity);
    clauses.push(`e."derived_severity" = $${params.length}`);
  }
  if (filter.actorType !== 'ALL') {
    params.push(filter.actorType);
    clauses.push(`e."derived_actor_type" = $${params.length}`);
  }

  return {
    whereSql: clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '',
    params,
  };
}

/** Read repository owning paginated immutable audit_logs reads (zero sibling TS imports, zero raw JSON secrets). */
@Injectable()
export class SuperadminAuditComplianceGlobalAuditOverviewReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Counts matching audit events and fetches clamped page rows in consistent order. */
  async findPage(
    filter: GlobalAuditFilter,
  ): Promise<{ rows: RawGlobalAuditRow[]; total: number; effectivePage: number }> {
    const dataSource = await this.masterDb.getDataSource();
    const { whereSql, params } = buildFilterClauses(filter);

    const countResult: unknown = await dataSource.query(
      `${ENRICHED_AUDIT_CTE} SELECT COUNT(*)::int AS "total" FROM enriched e ${whereSql}`,
      params,
    );
    const total = Array.isArray(countResult)
      ? Math.max(0, Math.trunc(Number((countResult[0] as { total?: number } | undefined)?.total)))
      : 0;

    if (total === 0) {
      return { rows: [], total: 0, effectivePage: 1 };
    }

    const totalPages = Math.max(1, Math.ceil(total / filter.limit));
    const effectivePage = Math.min(Math.max(1, filter.page), totalPages);
    const offset = (effectivePage - 1) * filter.limit;

    const pageParams = [...params, filter.limit, offset];
    const limitIdx = params.length + 1;
    const offsetIdx = params.length + 2;

    const rows: unknown = await dataSource.query(
      `${ENRICHED_AUDIT_CTE}
       SELECT
         e."id", e."created_at", e."actor_id", e."actor_name", e."actor_role",
         e."gym_id", e."gym_name", e."action", e."entity_type", e."entity_id",
         e."ip_address", e."correlation_id", e."derived_actor_type", e."derived_severity"
       FROM enriched e
       ${whereSql}
       ORDER BY e."created_at" DESC, e."id" ASC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      pageParams,
    );

    return {
      rows: Array.isArray(rows) ? (rows as RawGlobalAuditRow[]) : [],
      total,
      effectivePage,
    };
  }
}
