// RESPONSIBILITY: Read-only query service for campaign history and communication KPIs with tenant-scoped caching (Rules 0G, 71, 94, 106).
// FLOW: QueryController -> QueryService -> ReadRepo/RedisCacheService -> Mapper -> ApiSuccess<T>.

import { createHash } from 'node:crypto';

import { Injectable, Logger } from '@nestjs/common';

import { formatDateInTimezone, isValidIanaTimezone } from '@/core/utils/date-timezone.utils';
import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  HISTORY_CACHE_CONFIG,
  HISTORY_DEFAULTS,
  HISTORY_LIMITS,
} from '@/backend-manager/manager-modules/manager-communications/communications-history/history-constants/manager-communications-history.constants';
import { HistoryQueryFailedException } from '@/backend-manager/manager-modules/manager-communications/communications-history/history-exceptions/manager-communications-history.exceptions';
import {
  toHistoryCampaignWire,
  toHistoryKpiWire,
} from '@/backend-manager/manager-modules/manager-communications/communications-history/history-mappers/manager-communications-history.mapper';
import { ManagerCommHistoryReadRepository } from '@/backend-manager/manager-modules/manager-communications/communications-history/history-repositories/manager-communications-history-read.repository';

import type { HistoryCampaignsQueryDto } from '@/backend-manager/manager-modules/manager-communications/communications-history/history-dto/manager-communications-history-query.dto';
import type {
  HistoryCampaignsListServiceResult,
  HistoryKpiWire,
} from '@/backend-manager/manager-modules/manager-communications/communications-history/history-types/manager-communications-history.types';

/** Read-only query service strictly scoped to verified JWT (gymId, branchId). */
@Injectable()
export class ManagerCommHistoryQueryService {
  private readonly logger = new Logger(ManagerCommHistoryQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: ManagerCommHistoryReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  /** Lists paginated campaign history returning { campaigns, total } + PaginationMeta. */
  async findCampaigns(
    query: HistoryCampaignsQueryDto,
  ): Promise<HistoryCampaignsListServiceResult> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const page = query.page ?? HISTORY_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? HISTORY_LIMITS.DEFAULT_LIMIT;

    try {
      const scope = `${gymId}:${branchId}`;
      const searchHash = query.search
        ? createHash('sha256').update(query.search).digest('hex').slice(0, 16)
        : 'all';
      const cacheKey = this.redisCache.buildKey(
        HISTORY_CACHE_CONFIG.NAMESPACE,
        scope,
        `campaigns:${searchHash}:${query.channel ?? 'all'}:${page}:${limit}`,
      );
      const cached = await this.redisCache.get<HistoryCampaignsListServiceResult>(cacheKey);
      if (cached.status === 'HIT' && cached.value) return cached.value;

      const { rows, total } = await this.readRepo.findCampaigns({
        gymId,
        branchId,
        search: query.search,
        channel: query.channel,
        page,
        limit,
      });
      const result: HistoryCampaignsListServiceResult = {
        data: {
          campaigns: rows.map(toHistoryCampaignWire),
          total,
        },
        meta: buildPaginationMeta(total, page, limit),
      };
      await this.redisCache.set(cacheKey, result, HISTORY_CACHE_CONFIG.TTL_SECONDS);
      return result;
    } catch (error) {
      this.logger.error(
        `History campaigns query failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new HistoryQueryFailedException();
    }
  }

  /** Aggregates authoritative communication KPIs strictly scoped to (gymId, branchId). */
  async getKpis(): Promise<HistoryKpiWire> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const scope = `${gymId}:${branchId}`;
      const cacheKey = this.redisCache.buildKey(HISTORY_CACHE_CONFIG.NAMESPACE, scope, 'kpis');
      const cached = await this.redisCache.get<HistoryKpiWire>(cacheKey);
      if (cached.status === 'HIT' && cached.value) return cached.value;

      const rawTz = await this.readRepo.findTenantTimezone(gymId);
      const safeTz = isValidIanaTimezone(rawTz) ? rawTz : HISTORY_DEFAULTS.TIMEZONE;
      const monthPrefix = formatDateInTimezone(new Date(), safeTz).slice(0, 7);

      const row = await this.readRepo.aggregateKpis(gymId, branchId, monthPrefix, safeTz);
      const kpis = toHistoryKpiWire(row);
      await this.redisCache.set(cacheKey, kpis, HISTORY_CACHE_CONFIG.TTL_SECONDS);
      return kpis;
    } catch (error) {
      this.logger.error(
        `History KPIs query failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new HistoryQueryFailedException();
    }
  }
}
