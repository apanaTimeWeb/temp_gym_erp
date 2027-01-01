// RESPONSIBILITY: Fail-closed query service for membership plans list and detail with SHA-256 search cache keys (Rules 0G, 106, 109).
// FLOW: QueryController -> QueryService -> TenantContext + RedisCache(ver stamp) + ReadRepo -> PlanWire.

import { createHash } from 'node:crypto';

import { Injectable, Logger } from '@nestjs/common';

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';
import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  PLANS_CACHE_CONFIG,
  PLANS_LIMITS,
  PLANS_MESSAGES,
  PLANS_PATTERNS,
} from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-constants/admin-billing-plans-catalog.constants';
import {
  PlansInvalidIdException,
  PlansNotFoundException,
  PlansQueryFailedException,
} from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-exceptions/admin-billing-plans-catalog.exceptions';
import { mapPlanRowToWire } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-mappers/admin-billing-plans-catalog.mapper';
import { AdminBillingPlansCatalogReadRepository } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-repositories/admin-billing-plans-catalog-read.repository';

import type { AdminPlansListQueryDto } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-dto/admin-billing-plans-catalog-query.dto';
import type {
  PlansListResult,
  PlanWire,
} from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-types/admin-billing-plans-catalog.types';

/** Read-only query service strictly scoped to verified JWT `gymId`. */
@Injectable()
export class AdminBillingPlansCatalogQueryService {
  private readonly logger = new Logger(AdminBillingPlansCatalogQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminBillingPlansCatalogReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  private async getCacheVersion(gymId: string): Promise<string> {
    const verKey = this.redisCache.buildKey(PLANS_CACHE_CONFIG.NAMESPACE, gymId, 'ver');
    const found = await this.redisCache.get<string>(verKey);
    return found.status === CACHE_HEADER_VALUES.HIT && found.value ? found.value : '0';
  }

  /** Lists paginated membership plans with server-side filters and PaginationMeta. */
  async fetchAllPlans(query: AdminPlansListQueryDto): Promise<PlansListResult> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const page = query.page ?? PLANS_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? PLANS_LIMITS.DEFAULT_LIMIT;
    const sortKey = query.sortKey ?? 'createdAt';
    const sortDir = query.sortDir ?? 'desc';
    const searchHash = query.search
      ? createHash('sha256').update(query.search).digest('hex').slice(0, 16)
      : '';

    try {
      const ver = await this.getCacheVersion(gymId);
      const cacheId = `${PLANS_CACHE_CONFIG.LIST_PREFIX}:${ver}:${page}:${limit}:${sortKey}:${sortDir}:${query.tier ?? ''}:${query.isActive ?? ''}:${searchHash}`;
      const cacheKey = this.redisCache.buildKey(PLANS_CACHE_CONFIG.NAMESPACE, gymId, cacheId);
      const cached = await this.redisCache.get<PlansListResult>(cacheKey);
      if (cached.status === CACHE_HEADER_VALUES.HIT && cached.value) return cached.value;

      const { rows, total } = await this.readRepo.findPaginated({
        gymId,
        search: query.search,
        tier: query.tier,
        isActive: query.isActive,
        sortKey,
        sortDir,
        page,
        limit,
      });

      const result: PlansListResult = {
        data: rows.map(mapPlanRowToWire),
        meta: buildPaginationMeta(total, page, limit),
        message: PLANS_MESSAGES.LIST_LOADED,
      };
      await this.redisCache.set(cacheKey, result, PLANS_CACHE_CONFIG.TTL_SECONDS);
      return result;
    } catch (error) {
      this.logger.error(
        `Plans list query failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new PlansQueryFailedException();
    }
  }

  /** Fetches one plan by UUID scoped strictly to caller gymId. */
  async fetchPlanById(planId: string): Promise<PlanWire> {
    if (!PLANS_PATTERNS.UUID.test(planId)) throw new PlansInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const row = await this.readRepo.findById(gymId, planId);
      if (!row) throw new PlansNotFoundException();
      return mapPlanRowToWire(row);
    } catch (error) {
      if (error instanceof PlansNotFoundException) throw error;
      this.logger.error(
        `Plan detail query failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new PlansQueryFailedException();
    }
  }
}
