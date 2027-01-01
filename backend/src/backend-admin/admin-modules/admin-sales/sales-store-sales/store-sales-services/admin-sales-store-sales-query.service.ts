// RESPONSIBILITY: Read-only query service for GET /api/v1/admin/sales/store-{orders,summary} with Redis cache & RAG.
// FLOW: QueryController -> QueryService -> RedisCacheService -> ReadRepository -> Mapper/RAG.

import { createHash } from 'node:crypto';

import { Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  SALES_STORE_CACHE,
  SALES_STORE_DEFAULTS,
  SALES_STORE_MESSAGES,
} from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-constants/admin-sales-store-sales.constants';
import {
  buildSalesStoreWindow,
  escapeIlikePattern,
  normalizeBranchFilter,
} from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-domain/admin-sales-store-sales.domain';
import {
  SalesStoreBranchNotFoundException,
  SalesStoreInvalidRangeException,
  SalesStoreQueryFailedException,
} from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-exceptions/admin-sales-store-sales.exceptions';
import {
  formatStoreOrdersAsRag,
  formatStoreSummaryAsRag,
} from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-mappers/admin-sales-store-sales-rag.mapper';
import {
  mapSalesStoreOrders,
  mapSalesStoreSummary,
} from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-mappers/admin-sales-store-sales.mapper';
import { AdminSalesStoreSalesReadRepository } from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-repositories/admin-sales-store-sales-read.repository';

import type {
  SalesStoreOrdersQueryDto,
  SalesStoreSummaryQueryDto,
} from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-dto/admin-sales-store-sales.dto';
import type {
  SalesStoreOrdersResult,
  SalesStoreSummaryResult,
} from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-types/admin-sales-store-sales.types';

/** Read-only service returning store orders (batched items) and PAID summary metrics. */
@Injectable()
export class AdminSalesStoreSalesQueryService {
  private readonly logger = new Logger(AdminSalesStoreSalesQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminSalesStoreSalesReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  async fetchStoreOrders(query: SalesStoreOrdersQueryDto): Promise<SalesStoreOrdersResult | string> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const page = query.page ?? SALES_STORE_DEFAULTS.DEFAULT_PAGE;
    const limit = query.limit ?? SALES_STORE_DEFAULTS.DEFAULT_LIMIT;
    const branchId = normalizeBranchFilter(query.branchId);
    const ilikeSearch = escapeIlikePattern(query.search);

    try {
      const timezone = await this.readRepo.getTenantTimezone(gymId);
      const window = buildSalesStoreWindow(query, timezone);
      if (branchId) {
        if (!(await this.readRepo.existsBranch(gymId, branchId))) throw new SalesStoreBranchNotFoundException();
      }
      const searchHash = createHash('sha256').update(query.search?.trim().toLowerCase() ?? '').digest('hex').slice(0, 16);
      const cacheKey = this.redisCache.buildKey(
        SALES_STORE_CACHE.NAMESPACE,
        gymId,
        `orders:${branchId ?? 'ALL'}:${window.range}:${window.startDate}:${window.endDate}:p${page}:l${limit}:${searchHash}`,
      );
      const cached = await this.redisCache.get<SalesStoreOrdersResult>(cacheKey);
      let payload = cached.status === 'HIT' ? cached.value : null;
      if (!payload) {
        const { rows, items, total } = await this.readRepo.fetchOrdersPage({ gymId, window, branchId, ilikeSearch, page, limit });
        payload = { success: true, message: SALES_STORE_MESSAGES.ORDERS_OK, data: mapSalesStoreOrders(rows, items, total, page, limit), requestId };
        await this.redisCache.set(cacheKey, payload, SALES_STORE_CACHE.TTL_SECONDS);
      }
      if (query.format === 'rag') return formatStoreOrdersAsRag(payload.data);
      return { ...payload, requestId };
    } catch (error) {
      if (error instanceof SalesStoreInvalidRangeException || error instanceof SalesStoreBranchNotFoundException) throw error;
      this.logger.error(`Store orders query failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new SalesStoreQueryFailedException();
    }
  }

  async fetchStoreSummary(query: SalesStoreSummaryQueryDto): Promise<SalesStoreSummaryResult | string> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const branchId = normalizeBranchFilter(query.branchId);
    const ilikeSearch = escapeIlikePattern(query.search);

    try {
      const timezone = await this.readRepo.getTenantTimezone(gymId);
      const window = buildSalesStoreWindow(query, timezone);
      if (branchId) {
        if (!(await this.readRepo.existsBranch(gymId, branchId))) throw new SalesStoreBranchNotFoundException();
      }
      const searchHash = createHash('sha256').update(query.search?.trim().toLowerCase() ?? '').digest('hex').slice(0, 16);
      const cacheKey = this.redisCache.buildKey(
        SALES_STORE_CACHE.NAMESPACE,
        gymId,
        `summary:${branchId ?? 'ALL'}:${window.range}:${window.startDate}:${window.endDate}:${searchHash}`,
      );
      const cached = await this.redisCache.get<SalesStoreSummaryResult>(cacheKey);
      let payload = cached.status === 'HIT' ? cached.value : null;
      if (!payload) {
        const raw = await this.readRepo.fetchSummary({ gymId, window, branchId, ilikeSearch });
        payload = { success: true, message: SALES_STORE_MESSAGES.SUMMARY_OK, data: { summary: mapSalesStoreSummary(raw) }, requestId };
        await this.redisCache.set(cacheKey, payload, SALES_STORE_CACHE.TTL_SECONDS);
      }
      if (query.format === 'rag') return formatStoreSummaryAsRag(payload.data.summary);
      return { ...payload, requestId };
    } catch (error) {
      if (error instanceof SalesStoreInvalidRangeException || error instanceof SalesStoreBranchNotFoundException) throw error;
      this.logger.error(`Store summary query failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new SalesStoreQueryFailedException();
    }
  }
}
