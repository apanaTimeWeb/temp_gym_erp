// RESPONSIBILITY: Parameterized TENANT_DB read queries for inquiries list, detail, KPIs, plans, and timezone (Rules 7, 39B, 70, 92).
// FLOW: QueryService/Orchestrator -> ReadRepo -> TENANT_DB (strictly gym_id + branch_id scoped).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import {
  INQUIRY_FOLLOW_UP_STATUSES,
  INQUIRY_LIMITS,
  INQUIRY_SORT_COLUMN_MAP,
  InquiryStatusFilter,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-constants/manager-inquiries-pipeline.constants';
import { InquiryEntity } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-repositories/inquiry.entity';

import type {
  InquiryListFilterInput,
  RawInquiryStatsRow,
  RawMembershipPlanRow,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-types/manager-inquiries-pipeline.types';
import type { EntityManager } from 'typeorm';

/** Read-only repository enforcing dual-layer gym_id + branch_id isolation and statement_timeout reset. */
@Injectable()
export class ManagerInquiriesPipelineReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Queries paginated, filtered, and allowlist-sorted inquiries scoped to caller (gymId, branchId). */
  async findPaginated(input: InquiryListFilterInput): Promise<{ entities: InquiryEntity[]; total: number }> {
    const params: unknown[] = [input.gymId, input.branchId];
    const where: string[] = ['i."gym_id" = $1::uuid', 'i."branch_id" = $2::uuid', 'i."deleted_at" IS NULL'];

    if (input.search) {
      params.push(`%${input.search}%`);
      const idx = params.length;
      where.push(`(i."full_name" ILIKE $${idx} OR i."phone" ILIKE $${idx} OR COALESCE(i."email", '') ILIKE $${idx} OR i."interest" ILIKE $${idx})`);
    }
    if (input.status && input.status !== InquiryStatusFilter.ALL && input.status !== InquiryStatusFilter.ALL_TITLE) {
      if (input.status === InquiryStatusFilter.FOLLOW_UP) {
        params.push([...INQUIRY_FOLLOW_UP_STATUSES]);
        where.push(`i."status"::text = ANY($${params.length}::text[])`);
      } else {
        params.push(input.status);
        where.push(`i."status" = $${params.length}::"inquiries_status_enum"`);
      }
    }
    if (input.startDate) {
      params.push(input.startDate);
      where.push(`(i."created_at" AT TIME ZONE 'UTC')::date >= $${params.length}::date`);
    }
    if (input.endDate) {
      params.push(input.endDate);
      where.push(`(i."created_at" AT TIME ZONE 'UTC')::date <= $${params.length}::date`);
    }

    const whereSql = where.join(' AND ');
    const orderCol = INQUIRY_SORT_COLUMN_MAP[input.sortKey];
    const orderDir = input.sortDir === 'asc' ? 'ASC' : 'DESC';

    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const countRows = extractReturningRows<{ total: number }>(
        await runner.query(`SELECT COUNT(*)::int AS "total" FROM "inquiries" i WHERE ${whereSql}`, params),
      );
      const total = Number(countRows[0]?.total ?? 0);
      if (total === 0) return { entities: [], total: 0 };

      const listParams = [...params, input.limit, (input.page - 1) * input.limit];
      const idRows = extractReturningRows<{ id: string }>(
        await runner.query(
          `SELECT i."id" FROM "inquiries" i WHERE ${whereSql} ORDER BY ${orderCol} ${orderDir}, i."id" ASC LIMIT $${listParams.length - 1}::int OFFSET $${listParams.length}::int`,
          listParams,
        ),
      );
      const ids = idRows.map((r) => r.id);
      if (ids.length === 0) return { entities: [], total };

      const entities = await ds
        .getRepository(InquiryEntity)
        .createQueryBuilder('i')
        .where('i.gymId = :gymId', { gymId: input.gymId })
        .andWhere('i.branchId = :branchId', { branchId: input.branchId })
        .andWhere('i.deletedAt IS NULL')
        .andWhere('i.id IN (:...ids)', { ids })
        .getMany();
      const orderMap = new Map(ids.map((id, pos) => [id, pos]));
      entities.sort((a, b) => (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0));
      return { entities, total };
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Fetches one non-deleted inquiry scoped strictly to (gymId, branchId). */
  async findById(gymId: string, branchId: string, id: string, manager?: EntityManager): Promise<InquiryEntity | null> {
    const repo = manager
      ? manager.getRepository(InquiryEntity)
      : (await this.tenantDbManager.getCurrentTenantDataSource()).getRepository(InquiryEntity);
    return repo.findOne({ where: { id, gymId, branchId } });
  }

  /** Aggregates pipeline KPI counts scoped to (gymId, branchId) and optional tenant-TZ date bounds. */
  async getStats(
    gymId: string,
    branchId: string,
    startDate?: string,
    endDate?: string,
    timezone: string = INQUIRY_LIMITS.DEFAULT_TIMEZONE,
  ): Promise<RawInquiryStatsRow> {
    const params: unknown[] = [gymId, branchId, timezone];
    const where: string[] = ['"gym_id" = $1::uuid', '"branch_id" = $2::uuid', '"deleted_at" IS NULL'];
    if (startDate) {
      params.push(startDate);
      where.push(`("created_at" AT TIME ZONE $3)::date >= $${params.length}::date`);
    }
    if (endDate) {
      params.push(endDate);
      where.push(`("created_at" AT TIME ZONE $3)::date <= $${params.length}::date`);
    }
    const sql = `
      SELECT
        COUNT(*)::int AS "total",
        COUNT(*) FILTER (WHERE "status" = 'NEW'::"inquiries_status_enum")::int AS "new_count",
        COUNT(*) FILTER (WHERE "status"::text = ANY(ARRAY['FOLLOW_UP','CONTACTED','TRIAL_BOOKED']::text[]))::int AS "follow_up_count",
        COUNT(*) FILTER (WHERE "status" = 'CONVERTED'::"inquiries_status_enum")::int AS "converted_count",
        COUNT(*) FILTER (WHERE "status" = 'LOST'::"inquiries_status_enum")::int AS "lost_count"
      FROM "inquiries"
      WHERE ${where.join(' AND ')}`;

    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const rows = extractReturningRows<RawInquiryStatsRow>(await runner.query(sql, params));
      return rows[0] ?? { total: 0, new_count: 0, follow_up_count: 0, converted_count: 0, lost_count: 0 };
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Reads tenant business_timezone from tenant_settings (read-only). */
  async getTenantTimezone(gymId: string): Promise<string> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const rows = extractReturningRows<{ business_timezone: string }>(
        await runner.query(
          `SELECT "business_timezone" FROM "tenant_settings" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL ORDER BY "updated_at" DESC LIMIT 1`,
          [gymId],
        ),
      );
      return rows[0]?.business_timezone || INQUIRY_LIMITS.DEFAULT_TIMEZONE;
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Lists active membership plans for the caller's gym (read-only lookup). */
  async findActivePlans(gymId: string): Promise<RawMembershipPlanRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const raw: unknown = await runner.query(
        `SELECT "id", "name", "price_minor", "price_1_month_minor", "price_3_month_minor", "price_6_month_minor", "price_12_month_minor", "price_custom_minor", "currency"
         FROM "membership_plans"
         WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL AND "is_active" = true
         ORDER BY "name" ASC`,
        [gymId],
      );
      return extractReturningRows<RawMembershipPlanRow>(raw);
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Looks up one active membership plan scoped to gymId inside an active transaction. */
  async findActivePlanById(manager: EntityManager, gymId: string, planId: string): Promise<RawMembershipPlanRow | null> {
    const raw: unknown = await manager.query(
      `SELECT "id", "name", "price_minor", "price_1_month_minor", "price_3_month_minor", "price_6_month_minor", "price_12_month_minor", "price_custom_minor", "currency"
       FROM "membership_plans"
       WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL AND "is_active" = true
       LIMIT 1`,
      [gymId, planId],
    );
    return extractReturningRows<RawMembershipPlanRow>(raw)[0] ?? null;
  }
}
