// RESPONSIBILITY: Read-only query service for GET /api/v1/admin/gyms/comparison with Redis caching and RAG projection.
// FLOW: QueryController -> QueryService -> RedisCacheService -> ReadRepository -> Mapper/RAG.

import { Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  GYMS_COMPARISON_CACHE_CONFIG,
  GYMS_COMPARISON_DEFAULTS,
  GYMS_COMPARISON_MESSAGES,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-constants/admin-gyms-comparison.constants';
import { buildGymsComparisonWindow } from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-domain/admin-gyms-comparison.domain';
import {
  GymsComparisonInvalidRangeException,
  GymsComparisonQueryFailedException,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-exceptions/admin-gyms-comparison.exceptions';
import { formatGymsComparisonAsRag } from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-mappers/admin-gyms-comparison-rag.mapper';
import { mapComparisonBranches } from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-mappers/admin-gyms-comparison.mapper';
import { AdminGymsComparisonReadRepository } from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-repositories/admin-gyms-comparison-read.repository';

import type { GymsComparisonQueryDto } from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-dto/admin-gyms-comparison.dto';
import type { GymsComparisonResult } from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-types/admin-gyms-comparison.types';

/** Read-only service benchmarking all non-deleted branches owned by the authenticated tenant gym. */
@Injectable()
export class AdminGymsComparisonQueryService {
  private readonly logger = new Logger(AdminGymsComparisonQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminGymsComparisonReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  async fetchComparisonBranches(query: GymsComparisonQueryDto): Promise<GymsComparisonResult | string> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const range = query.range ?? GYMS_COMPARISON_DEFAULTS.DEFAULT_RANGE;
    const search = query.search?.trim() || undefined;
    try {
      const timezone = await this.readRepo.getTenantTimezone(gymId);
      const window = buildGymsComparisonWindow(range, query.startDate, query.endDate, timezone);
      const cacheKey = this.redisCache.buildKey(
        GYMS_COMPARISON_CACHE_CONFIG.NAMESPACE,
        gymId,
        `${range}:${window.startDate}:${window.endDate}:${search ?? 'ALL'}`,
      );
      const cached = await this.redisCache.get<GymsComparisonResult>(cacheKey);
      let payload = cached.status === 'HIT' ? cached.value : null;
      if (!payload) {
        const raw = await this.readRepo.fetchComparisonBranches(gymId, window, search);
        payload = {
          success: true,
          message: GYMS_COMPARISON_MESSAGES.LIST_OK,
          data: mapComparisonBranches(raw),
          requestId,
        };
        await this.redisCache.set(cacheKey, payload, GYMS_COMPARISON_CACHE_CONFIG.TTL_SECONDS);
      }
      if (query.format === 'rag') return formatGymsComparisonAsRag(payload.data);
      return { ...payload, requestId };
    } catch (error) {
      if (error instanceof GymsComparisonInvalidRangeException) throw error;
      this.logger.error(`Gyms comparison failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new GymsComparisonQueryFailedException();
    }
  }
}
