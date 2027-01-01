// RESPONSIBILITY: Parameterized read queries for platform_gyms directory, plans dropdown, stats, and lookup (Rules 7, 29, 92, 94).
// FLOW: Orchestrator -> SuperadminGymsReadRepository -> MASTER_DB.

import { Injectable } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import {
  GYM_DIRECTORY_LIMITS,
  GYM_SORT_COLUMN_MAP,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-constants/superadmin-gyms-directory.constants';
import { SuperadminGymMapper } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-mappers/superadmin-gym.mapper';
import { PlatformGymEntity } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-repositories/platform-gym.entity';

import type { SuperadminGymDomain } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-domain/superadmin-gym.domain';
import type { SuperadminGymsListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-dto/superadmin-gyms-list-query.dto';
import type {
  SuperadminGymPlanOptionWire,
  SuperadminGymStatsPayload,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-types/superadmin-gyms-directory.types';
import type { PaginationMeta } from '@/core/types/pagination.types';

interface RawStatsRow {
  total: string;
  active: string;
  trial: string;
  suspended: string;
  cancelled: string;
}

interface RawPlanOptionRow {
  id: string;
  name: string;
  price_monthly_minor: string;
  currency: string;
}

function escapeLikePattern(raw: string): string {
  return raw.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
}

/** Read repository owning paginated listing, plan options, detail lookup, and stats aggregation on MASTER_DB. */
@Injectable()
export class SuperadminGymsReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Returns filtered, paginated active gyms plus canonical PaginationMeta (Rule 94). */
  async listGyms(
    query: SuperadminGymsListQueryDto,
  ): Promise<{ items: SuperadminGymDomain[]; meta: PaginationMeta }> {
    const ds = await this.masterDb.getDataSource();
    const qb = ds
      .getRepository(PlatformGymEntity)
      .createQueryBuilder('g')
      .where('g."deleted_at" IS NULL');

    if (query.search && query.search.trim().length > 0) {
      const pattern = `%${escapeLikePattern(query.search.trim())}%`;
      qb.andWhere(
        `(g."gym_name" ILIKE :pattern ESCAPE '\\' OR g."code" ILIKE :pattern ESCAPE '\\' OR g."slug" ILIKE :pattern ESCAPE '\\' OR g."owner_email" ILIKE :pattern ESCAPE '\\')`,
        { pattern },
      );
    }

    if (query.plan && query.plan.trim().length > 0 && query.plan !== 'All') {
      qb.andWhere(
        `(LOWER(g."plan_label") = LOWER(:plan) OR EXISTS (
          SELECT 1
          FROM "platform_saas_subscriptions" s
          INNER JOIN "platform_saas_plans" p ON p."id" = s."plan_id" AND p."deleted_at" IS NULL
          WHERE s."gym_id" = g."id"
            AND s."deleted_at" IS NULL
            AND s."status" IN ('TRIAL', 'ACTIVE', 'PAST_DUE')
            AND (p."id"::text = :plan OR LOWER(p."code") = LOWER(:plan) OR LOWER(p."name") = LOWER(:plan))
        ))`,
        { plan: query.plan.trim() },
      );
    }

    if (query.status && query.status !== 'All') {
      if (query.status === 'SUSPENDED' || query.status === 'INACTIVE') {
        qb.andWhere('g."access_status" = :accessStatus', { accessStatus: 'INACTIVE' });
      } else if (query.status === 'ACTIVE') {
        qb.andWhere('g."access_status" = :activeAccess AND g."subscription_state" = :subState', {
          activeAccess: 'ACTIVE',
          subState: 'ACTIVE',
        });
      } else {
        qb.andWhere('g."subscription_state" = :subState', { subState: query.status });
      }
    }

    const orderCol = GYM_SORT_COLUMN_MAP[query.sortBy ?? 'createdAt'] ?? 'g."created_at"';
    const orderDir = query.sortOrder === 'asc' ? 'ASC' : 'DESC';
    const offset = (query.page - 1) * query.limit;

    const [entities, total] = await qb
      .orderBy(orderCol, orderDir)
      .skip(offset)
      .take(query.limit)
      .getManyAndCount();

    return {
      items: entities.map((row) => SuperadminGymMapper.toDomain(row)),
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }

  /** Fetches a single active gym by UUID, returning null if absent or soft-deleted. */
  async findActiveById(gymId: string): Promise<SuperadminGymDomain | null> {
    const ds = await this.masterDb.getDataSource();
    const row = await ds.getRepository(PlatformGymEntity).findOne({
      where: { id: gymId },
    });
    return row ? SuperadminGymMapper.toDomain(row) : null;
  }

  /** Lists active SaaS plans matching FE SuperadminGymsPlanOptionSchema (ANNUAL normalized / 12). */
  async listPlans(): Promise<SuperadminGymPlanOptionWire[]> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT
         "id",
         "name",
         (CASE WHEN "billing_cycle" = 'ANNUAL' THEN ROUND("price_minor"::numeric / 12) ELSE "price_minor" END)::bigint::text AS "price_monthly_minor",
         "currency"
       FROM "platform_saas_plans"
       WHERE "deleted_at" IS NULL AND "is_active" = true
       ORDER BY "price_minor" ASC, "name" ASC
       LIMIT $1`,
      [GYM_DIRECTORY_LIMITS.MAX_PLANS_LIST],
    );
    return extractReturningRows<RawPlanOptionRow>(raw).map((r) => ({
      id: r.id,
      name: r.name,
      priceMonthly: Math.max(0, Number(r.price_monthly_minor)),
      currency: r.currency.trim().toUpperCase(),
    }));
  }

  /** Checks active uniqueness across slug or db_name before insert. */
  async existsByUniqueIdentifiers(slug: string, dbName: string): Promise<boolean> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT 1 FROM "platform_gyms" WHERE ("slug" = $1 OR "db_name" = $2) AND "deleted_at" IS NULL LIMIT 1`,
      [slug, dbName],
    );
    return extractReturningRows<Record<string, unknown>>(raw).length > 0;
  }

  /** Computes aggregate counts matching GymStatsSchema 1:1. */
  async getStats(): Promise<SuperadminGymStatsPayload> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT
         COUNT(*)::text AS total,
         COUNT(*) FILTER (WHERE "access_status" = 'ACTIVE' AND "subscription_state" = 'ACTIVE')::text AS active,
         COUNT(*) FILTER (WHERE "access_status" = 'ACTIVE' AND "subscription_state" = 'TRIAL')::text AS trial,
         COUNT(*) FILTER (WHERE "access_status" = 'INACTIVE')::text AS suspended,
         COUNT(*) FILTER (WHERE "subscription_state" = 'CANCELLED')::text AS cancelled
       FROM "platform_gyms"
       WHERE "deleted_at" IS NULL`,
    );
    const row = extractReturningRows<RawStatsRow>(raw)[0];
    return {
      total: Number(row?.total ?? 0),
      active: Number(row?.active ?? 0),
      trial: Number(row?.trial ?? 0),
      suspended: Number(row?.suspended ?? 0),
      cancelled: Number(row?.cancelled ?? 0),
    };
  }
}
