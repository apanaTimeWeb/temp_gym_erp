// RESPONSIBILITY: Parameterized read-only SQL queries over platform_saas_coupons and platform_saas_coupon_redemptions (Rules 0A.2, 7, 94).
// FLOW: QueryService -> ReadRepository -> paginated coupon rows & joined redemption history.

import { Injectable } from '@nestjs/common';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { COUPON_RETURNING_COLUMNS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-repositories/superadmin-billing-coupons-audit.utils';

import type {
  CouponListFilter,
  RawCouponRedemptionRow,
  RawPlatformCouponRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-types/superadmin-billing-coupons-management.types';

function escapeLikePattern(raw: string): string {
  return raw.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
}

function buildCouponWhere(filter: CouponListFilter): { whereSql: string; params: unknown[] } {
  const params: unknown[] = [];
  const clauses: string[] = [
    filter.status === 'DELETED' ? `"deleted_at" IS NOT NULL` : `"deleted_at" IS NULL`,
  ];

  if (filter.status === 'ACTIVE') {
    clauses.push(
      `"status" = 'ACTIVE' AND "valid_until" >= now() AND ("max_uses" IS NULL OR "used_count" < "max_uses")`,
    );
  } else if (filter.status === 'INACTIVE') {
    clauses.push(`"status" = 'DISABLED'`);
  } else if (filter.status === 'EXPIRED') {
    clauses.push(`("status" = 'EXPIRED' OR ("status" = 'ACTIVE' AND "valid_until" < now()))`);
  } else if (filter.status === 'DEPLETED') {
    clauses.push(
      `"status" = 'ACTIVE' AND "valid_until" >= now() AND "max_uses" IS NOT NULL AND "used_count" >= "max_uses"`,
    );
  }

  if (filter.kpi === 'ACTIVE') {
    clauses.push(
      `"status" = 'ACTIVE' AND "valid_until" >= now() AND ("max_uses" IS NULL OR "used_count" < "max_uses")`,
    );
  } else if (filter.kpi === 'REDEEMED') {
    clauses.push(`"used_count" > 0`);
  }

  if (filter.search) {
    params.push(`%${escapeLikePattern(filter.search)}%`);
    const idx = params.length;
    clauses.push(`("code" ILIKE $${idx} ESCAPE '\\' OR "id"::text ILIKE $${idx} ESCAPE '\\')`);
  }
  if (filter.startDate) {
    params.push(filter.startDate);
    clauses.push(`("valid_until" AT TIME ZONE 'UTC')::date >= $${params.length}::date`);
  }
  if (filter.endDate) {
    params.push(filter.endDate);
    clauses.push(`("valid_until" AT TIME ZONE 'UTC')::date <= $${params.length}::date`);
  }

  return { whereSql: `WHERE ${clauses.join(' AND ')}`, params };
}

/** Read repository owning coupon catalog queries and redemption history lookups. */
@Injectable()
export class SuperadminBillingCouponsReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Fetches filtered paginated coupon rows plus exact total count. */
  async findPage(
    filter: CouponListFilter,
  ): Promise<{ rows: RawPlatformCouponRow[]; total: number }> {
    const dataSource = await this.masterDb.getDataSource();
    const { whereSql, params } = buildCouponWhere(filter);

    const countRes: unknown = await dataSource.query(
      `SELECT COUNT(*)::int AS "total" FROM "platform_saas_coupons" ${whereSql}`,
      params,
    );
    const total = Array.isArray(countRes)
      ? Math.max(0, Math.trunc(Number((countRes[0] as { total?: number } | undefined)?.total)))
      : 0;
    if (total === 0) return { rows: [], total: 0 };

    const offset = (Math.max(1, filter.page) - 1) * filter.limit;
    const pageParams = [...params, filter.limit, offset];
    const rows: unknown = await dataSource.query(
      `SELECT ${COUPON_RETURNING_COLUMNS}
       FROM "platform_saas_coupons"
       ${whereSql}
       ORDER BY "created_at" DESC, "id" ASC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      pageParams,
    );
    return { rows: Array.isArray(rows) ? (rows as RawPlatformCouponRow[]) : [], total };
  }

  /** Checks whether a coupon row exists (including soft-deleted for audit history inspection). */
  async existsById(id: string): Promise<boolean> {
    const dataSource = await this.masterDb.getDataSource();
    const rows: unknown = await dataSource.query(
      `SELECT "id" FROM "platform_saas_coupons" WHERE "id" = $1 LIMIT 1`,
      [id],
    );
    return Array.isArray(rows) && rows.length > 0;
  }

  /** Returns immutable redemption ledger rows joined with gym and plan names. */
  async findRedemptions(couponId: string): Promise<RawCouponRedemptionRow[]> {
    const dataSource = await this.masterDb.getDataSource();
    const rows: unknown = await dataSource.query(
      `SELECT
         r."id",
         g."gym_name",
         p."name" AS "plan_name",
         r."discount_applied_minor"::text AS "discount_applied_minor",
         r."currency",
         r."redeemed_at"
       FROM "platform_saas_coupon_redemptions" r
       LEFT JOIN "platform_gyms" g ON g."id" = r."gym_id"
       LEFT JOIN "platform_saas_plans" p ON p."id" = r."plan_id"
       WHERE r."coupon_id" = $1
       ORDER BY r."redeemed_at" DESC, r."id" ASC
       LIMIT 200`,
      [couponId],
    );
    return Array.isArray(rows) ? (rows as RawCouponRedemptionRow[]) : [];
  }
}
