// RESPONSIBILITY: Fail-closed query service for blacklist list and KPI counters with SHA-256 search cache keys (Rules 0G, 35, 106, 118).
// FLOW: QueryController -> QueryService -> TenantContext + RedisCache(ver stamp) + ReadRepo -> masked wire DTO.

import { createHash } from 'node:crypto';

import { Injectable, Logger } from '@nestjs/common';

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';
import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  BLACKLIST_CACHE_CONFIG,
  BLACKLIST_LIMITS,
  BLACKLIST_MESSAGES,
  BLACKLIST_PATTERNS,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-constants/admin-members-blacklist-management.constants';
import { computeTenantMonthBounds } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-domain/admin-members-blacklist-management.domain';
import {
  BlacklistInvalidBranchIdException,
  BlacklistQueryFailedException,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-exceptions/admin-members-blacklist-management.exceptions';
import {
  mapBlacklistKpiRowToWire,
  mapBlacklistRowToWire,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-mappers/admin-members-blacklist-management.mapper';
import { AdminMembersBlacklistManagementReadRepository } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-repositories/admin-members-blacklist-management-read.repository';

import type { AdminBlacklistListQueryDto } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-dto/admin-members-blacklist-management-query.dto';
import type {
  BlacklistKpiWire,
  BlacklistListResult,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-types/admin-members-blacklist-management.types';

/** Read-only query service strictly scoped to verified JWT `gymId`. */
@Injectable()
export class AdminMembersBlacklistManagementQueryService {
  private readonly logger = new Logger(AdminMembersBlacklistManagementQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminMembersBlacklistManagementReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  private normalizeBranchFilter(branchId?: string, legacyGymAlias?: string): string | undefined {
    const candidate = branchId ?? legacyGymAlias;
    if (!candidate || candidate.toLowerCase() === BLACKLIST_LIMITS.ALL_SENTINEL) return undefined;
    if (!BLACKLIST_PATTERNS.UUID.test(candidate)) {
      throw new BlacklistInvalidBranchIdException();
    }
    return candidate;
  }

  private async getCacheVersion(gymId: string): Promise<string> {
    const verKey = this.redisCache.buildKey(BLACKLIST_CACHE_CONFIG.NAMESPACE, gymId, 'ver');
    const found = await this.redisCache.get<string>(verKey);
    return found.status === CACHE_HEADER_VALUES.HIT && found.value ? found.value : '0';
  }

  /** Lists paginated blacklist entries with masked contact PII and PaginationMeta. */
  async fetchBlacklist(query: AdminBlacklistListQueryDto): Promise<BlacklistListResult> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const branchId = this.normalizeBranchFilter(query.branchId, query.gymId);
    const page = query.page ?? BLACKLIST_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? BLACKLIST_LIMITS.DEFAULT_LIMIT;
    const sortKey = query.sortKey ?? 'blacklistedAt';
    const sortDir = query.sortDir ?? 'desc';
    const searchHash = query.search
      ? createHash('sha256').update(query.search).digest('hex').slice(0, 16)
      : '';

    try {
      const ver = await this.getCacheVersion(gymId);
      const cacheId = `${BLACKLIST_CACHE_CONFIG.LIST_PREFIX}:${ver}:${branchId ?? 'all'}:${page}:${limit}:${sortKey}:${sortDir}:${query.scope ?? ''}:${query.isActive ?? ''}:${searchHash}`;
      const cacheKey = this.redisCache.buildKey(BLACKLIST_CACHE_CONFIG.NAMESPACE, gymId, cacheId);
      const cached = await this.redisCache.get<BlacklistListResult>(cacheKey);
      if (cached.status === CACHE_HEADER_VALUES.HIT && cached.value) return cached.value;

      const { rows, total } = await this.readRepo.findPaginated({
        gymId,
        search: query.search,
        scope: query.scope,
        branchId,
        isActive: query.isActive,
        sortKey,
        sortDir,
        page,
        limit,
      });

      const result: BlacklistListResult = {
        data: rows.map(mapBlacklistRowToWire),
        meta: buildPaginationMeta(total, page, limit),
        message: BLACKLIST_MESSAGES.LIST_LOADED,
      };
      await this.redisCache.set(cacheKey, result, BLACKLIST_CACHE_CONFIG.TTL_SECONDS);
      return result;
    } catch (error) {
      if (error instanceof BlacklistInvalidBranchIdException) throw error;
      this.logger.error(
        `Blacklist list query failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new BlacklistQueryFailedException();
    }
  }

  /** Computes blacklist KPI counts evaluated in tenant `business_timezone`. */
  async fetchKpis(): Promise<BlacklistKpiWire> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const cacheKey = this.redisCache.buildKey(
      BLACKLIST_CACHE_CONFIG.NAMESPACE,
      gymId,
      BLACKLIST_CACHE_CONFIG.KPI_PREFIX,
    );

    try {
      const cached = await this.redisCache.get<BlacklistKpiWire>(cacheKey);
      if (cached.status === CACHE_HEADER_VALUES.HIT && cached.value) return cached.value;

      const tz = await this.readRepo.getTenantTimezone(gymId);
      const { monthStart, monthEnd } = computeTenantMonthBounds(new Date(), tz);
      const row = await this.readRepo.getKpis(gymId, monthStart, monthEnd, tz);
      const kpis = mapBlacklistKpiRowToWire(row);
      await this.redisCache.set(cacheKey, kpis, BLACKLIST_CACHE_CONFIG.TTL_SECONDS);
      return kpis;
    } catch (error) {
      this.logger.error(
        `Blacklist KPI query failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new BlacklistQueryFailedException();
    }
  }
}
