// RESPONSIBILITY: Branch-scoped read repository for TENANT_DB.store_products and authorized read-only store_orders aggregate (Rules 7, 39A, 56, 63, 89).
// FLOW: QueryService / Orchestrator -> ReadRepo -> TenantDataSourceManagerService -> TENANT_DB.

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import {
  escapeProductLikePattern,
  resolveSafeSortProperty,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-domain/manager-store-products-catalog.domain';
import { StoreProductEntity } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-repositories/store-product.entity';

import type { StoreProductListFilter } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-types/manager-store-products-catalog.types';
import type { EntityManager, QueryRunner } from 'typeorm';

/** Parameterized read repository enforcing gymId + branchId + soft-delete predicates on every query. */
@Injectable()
export class ManagerStoreProductsCatalogReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  private async withRunner<T>(work: (runner: QueryRunner) => Promise<T>): Promise<T> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      return await work(runner);
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Fetches paginated, filtered, and allowlist-sorted store products (short-circuits when total === 0). */
  async findPaginated(
    filter: StoreProductListFilter,
  ): Promise<{ entities: StoreProductEntity[]; total: number }> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const qb = ds
      .getRepository(StoreProductEntity)
      .createQueryBuilder('p')
      .where('p.gymId = :gymId', { gymId: filter.gymId })
      .andWhere('p.branchId = :branchId', { branchId: filter.branchId })
      .andWhere('p.deletedAt IS NULL');

    if (filter.category) {
      qb.andWhere('p.category = :category', { category: filter.category });
    }
    if (filter.stock === 'IN_STOCK') {
      qb.andWhere('p.stockQty > 0');
    } else if (filter.stock === 'OUT_OF_STOCK') {
      qb.andWhere('p.stockQty <= 0');
    } else if (filter.stock === 'LOW_STOCK') {
      qb.andWhere('p.stockQty > 0 AND p.stockQty <= p.reorderThreshold');
    }
    if (filter.search && filter.search.trim().length > 0) {
      qb.andWhere(
        `(p.name ILIKE :q ESCAPE '\\' OR p.category ILIKE :q ESCAPE '\\' OR p.sku ILIKE :q ESCAPE '\\' OR COALESCE(p.barcode, '') ILIKE :q ESCAPE '\\')`,
        { q: `%${escapeProductLikePattern(filter.search.trim())}%` },
      );
    }

    const total = await qb.getCount();
    if (total === 0) return { entities: [], total: 0 };

    const safeProp = resolveSafeSortProperty(filter.sortBy);
    const dir = filter.sortOrder === 'ASC' ? 'ASC' : 'DESC';
    const entities = await qb
      .orderBy(`p.${safeProp}`, dir)
      .addOrderBy('p.id', 'DESC')
      .skip((filter.page - 1) * filter.limit)
      .take(filter.limit)
      .getMany();

    return { entities, total };
  }

  /** Fetches a single active product strictly inside caller (gymId, branchId) scope. */
  async findById(
    gymId: string,
    branchId: string,
    id: string,
    manager?: EntityManager,
  ): Promise<StoreProductEntity | null> {
    const runner = manager ?? (await this.tenantDbManager.getCurrentTenantDataSource());
    return runner.getRepository(StoreProductEntity).findOne({
      where: { id, gymId, branchId },
    });
  }

  /** Returns total active product count and low-stock products inside caller branch. */
  async fetchCatalogSummary(
    gymId: string,
    branchId: string,
  ): Promise<{ totalProducts: number; lowStockProducts: StoreProductEntity[] }> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const repo = ds.getRepository(StoreProductEntity);
    const totalProducts = await repo.count({ where: { gymId, branchId } });
    const lowStockProducts = await repo
      .createQueryBuilder('p')
      .where('p.gymId = :gymId', { gymId })
      .andWhere('p.branchId = :branchId', { branchId })
      .andWhere('p.deletedAt IS NULL')
      .andWhere('p.isActive = true')
      .andWhere('p.stockQty <= p.reorderThreshold')
      .orderBy('p.stockQty', 'ASC')
      .addOrderBy('p.name', 'ASC')
      .limit(50)
      .getMany();
    return { totalProducts, lowStockProducts };
  }

  /** Authorized read-only aggregate against TENANT_DB.store_orders (settled PAID orders only — Rule 118). */
  async fetchSettledOrderMetrics(
    gymId: string,
    branchId: string,
  ): Promise<{ totalOrders: number; totalRevenueMinor: number }> {
    return this.withRunner(async (runner) => {
      const rows: Array<{ total_orders: string; total_revenue_minor: string }> = await runner.query(
        `SELECT
           COUNT(*) FILTER (WHERE "status" = 'PAID'::store_orders_status_enum)::text AS "total_orders",
           COALESCE(SUM("total_minor") FILTER (WHERE "status" = 'PAID'::store_orders_status_enum), 0)::text AS "total_revenue_minor"
         FROM "store_orders"
         WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "deleted_at" IS NULL`,
        [gymId, branchId],
      );
      const row = rows[0];
      return {
        totalOrders: Number(row?.total_orders ?? 0),
        totalRevenueMinor: Number(row?.total_revenue_minor ?? 0),
      };
    });
  }
}
