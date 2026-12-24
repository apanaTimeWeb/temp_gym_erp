// RESPONSIBILITY: Fail-closed query service for coupons list, KPIs, and branch references with SHA-256 search cache keys (Rules 0G, 106, 118).
// FLOW: QueryController -> QueryService -> TenantContext + RedisCache(ver stamp) + ReadRepo -> DTO.

import { createHash } from 'node:crypto';

import { Injectable, Logger } from '@nestjs/common';

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';
import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  COUPONS_CACHE_CONFIG,
  COUPONS_LIMITS,
  COUPONS_MESSAGES,
  CouponDateRangeFilter,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-constants/admin-billing-coupons-management.constants';
import {
  assertValidDateRange,
  computeCouponDateBounds,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-domain/admin-billing-coupons-management.domain';
import {
  CouponsInvalidDateRangeException,
  CouponsQueryFailedException,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-exceptions/admin-billing-coupons-management.exceptions';
import {
  mapCouponRowToWire,
  mapCouponsKpiRowToWire,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-mappers/admin-billing-coupons-management.mapper';
import { AdminBillingCouponsManagementReadRepository } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-repositories/admin-billing-coupons-management-read.repository';

import type { AdminCouponsListQueryDto } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-dto/admin-billing-coupons-management-query.dto';
import type {
  CouponBranchRefWire,
  CouponsKpiWire,
  CouponsListResult,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-types/admin-billing-coupons-management.types';

/** Read-only query service strictly scoped to verified JWT `gymId`. */
@Injectable()
export class AdminBillingCouponsManagementQueryService {
  private readonly logger = new Logger(AdminBillingCouponsManagementQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminBillingCouponsManagementReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  private async getCacheVersion(gymId: string): Promise<string> {
    const verKey = this.redisCache.buildKey(COUPONS_CACHE_CONFIG.NAMESPACE, gymId, 'ver');
    const found = await this.redisCache.get<string>(verKey);
    return found.status === CACHE_HEADER_VALUES.HIT && found.value ? found.value : '0';
  }

  /** Lists paginated coupons with tenant-timezone expiry status and PaginationMeta. */
  async fetchCoupons(query: AdminCouponsListQueryDto): Promise<CouponsListResult> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    if (query.dateRange === CouponDateRangeFilter.CUSTOM) {
      if (!query.startDate || !query.endDate) throw new CouponsInvalidDateRangeException();
      assertValidDateRange(query.startDate, query.endDate);
    }

    const page = query.page ?? COUPONS_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? COUPONS_LIMITS.DEFAULT_LIMIT;
    const sortKey = query.sortKey ?? 'createdAt';
    const sortDir = query.sortDir ?? 'desc';
    const searchHash = query.search
      ? createHash('sha256').update(query.search).digest('hex').slice(0, 16)
      : '';

    try {
      const ver = await this.getCacheVersion(gymId);
      const cacheId = `${COUPONS_CACHE_CONFIG.LIST_PREFIX}:${ver}:${page}:${limit}:${sortKey}:${sortDir}:${query.status ?? ''}:${query.dateRange ?? ''}:${query.startDate ?? ''}:${query.endDate ?? ''}:${searchHash}`;
      const cacheKey = this.redisCache.buildKey(COUPONS_CACHE_CONFIG.NAMESPACE, gymId, cacheId);
      const cached = await this.redisCache.get<CouponsListResult>(cacheKey);
      if (cached.status === CACHE_HEADER_VALUES.HIT && cached.value) return cached.value;

      const tz = await this.readRepo.getTenantTimezone(gymId);
      const bounds = computeCouponDateBounds(new Date(), tz);
      const { rows, total } = await this.readRepo.findPaginated({
        gymId, search: query.search, status: query.status, dateRange: query.dateRange,
        startDate: query.startDate, endDate: query.endDate, bounds, sortKey, sortDir, page, limit,
      });

      const result: CouponsListResult = {
        data: rows.map((row) => mapCouponRowToWire(row, bounds.today)),
        meta: buildPaginationMeta(total, page, limit),
        message: COUPONS_MESSAGES.LIST_LOADED,
      };
      await this.redisCache.set(cacheKey, result, COUPONS_CACHE_CONFIG.TTL_SECONDS);
      return result;
    } catch (error) {
      if (error instanceof CouponsInvalidDateRangeException) throw error;
      this.logger.error(
        `Coupons list query failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new CouponsQueryFailedException();
    }
  }

  /** Returns live KPIs backed strictly by real coupon_redemptions rows. */
  async fetchKpis(): Promise<CouponsKpiWire> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const cacheKey = this.redisCache.buildKey(COUPONS_CACHE_CONFIG.NAMESPACE, gymId, COUPONS_CACHE_CONFIG.KPI_PREFIX);

    try {
      const cached = await this.redisCache.get<CouponsKpiWire>(cacheKey);
      if (cached.status === CACHE_HEADER_VALUES.HIT && cached.value) return cached.value;

      const tz = await this.readRepo.getTenantTimezone(gymId);
      const { today } = computeCouponDateBounds(new Date(), tz);
      const kpis = mapCouponsKpiRowToWire(await this.readRepo.getKpis(gymId, today));
      await this.redisCache.set(cacheKey, kpis, COUPONS_CACHE_CONFIG.TTL_SECONDS);
      return kpis;
    } catch (error) {
      this.logger.error(
        `Coupons KPI query failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new CouponsQueryFailedException();
    }
  }

  /** Lists active branch references owned by caller gymId. */
  async fetchBranchReferences(): Promise<CouponBranchRefWire[]> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      return await this.readRepo.findBranchRefs(gymId);
    } catch (error) {
      this.logger.error(
        `Coupon branch refs query failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new CouponsQueryFailedException();
    }
  }
}
