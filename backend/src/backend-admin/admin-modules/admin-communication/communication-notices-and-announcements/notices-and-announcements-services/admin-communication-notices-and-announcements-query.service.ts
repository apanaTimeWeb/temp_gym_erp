// RESPONSIBILITY: Read-only query service for announcements list & KPIs with tenant-scoped Redis caching and UUID branch alias safety.
// FLOW: QueryController -> QueryService -> RedisCacheService / ReadRepo -> Mapper -> ApiResponse.

import { createHash } from 'node:crypto';

import { Injectable, Logger } from '@nestjs/common';

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  ANNOUNCEMENTS_CACHE_CONFIG,
  ANNOUNCEMENTS_MESSAGES,
  ANNOUNCEMENTS_PATTERNS,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-constants/admin-communication-notices-and-announcements.constants';
import {
  AnnouncementsBranchNotFoundException,
  AnnouncementsInvalidIdException,
  AnnouncementsQueryFailedException,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-exceptions/admin-communication-notices-and-announcements.exceptions';
import {
  mapAnnouncementKpis,
  mapAnnouncementRow,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-mappers/admin-communication-notices-and-announcements.mapper';
import { AdminCommNoticesReadRepository } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-repositories/admin-communication-notices-and-announcements-read.repository';

import type { AdminAnnouncementsQueryDto } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-dto/admin-communication-notices-and-announcements-query.dto';
import type {
  AnnouncementKpiDto,
  AnnouncementKpiResult,
  AnnouncementListResult,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-types/admin-communication-notices-and-announcements.types';

/** Query service strictly reading `TENANT_DB.announcements` inside verified JWT `gym_id`. */
@Injectable()
export class AdminCommNoticesQueryService {
  private readonly logger = new Logger(AdminCommNoticesQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly redisCache: RedisCacheService,
    private readonly readRepo: AdminCommNoticesReadRepository,
  ) {}

  private normalizeBranchFilter(branchId?: string, legacyGymId?: string): string | undefined {
    const raw = (branchId ?? legacyGymId ?? '').trim();
    if (!raw || raw.toUpperCase() === 'ALL') return undefined;
    if (!ANNOUNCEMENTS_PATTERNS.UUID.test(raw)) throw new AnnouncementsInvalidIdException();
    return raw.toLowerCase();
  }

  private async getCacheVersion(gymId: string): Promise<string> {
    const key = this.redisCache.buildKey(ANNOUNCEMENTS_CACHE_CONFIG.NAMESPACE, gymId, 'ver');
    const hit = await this.redisCache.get<string>(key);
    return hit.status === CACHE_HEADER_VALUES.HIT && hit.value ? hit.value : 'v1';
  }

  async fetchAnnouncements(query: AdminAnnouncementsQueryDto): Promise<AnnouncementListResult> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const branchId = this.normalizeBranchFilter(query.branchId, query.gymId);
      if (branchId) {
        const owned = await this.readRepo.findActiveBranchesByIds(gymId, [branchId]);
        if (owned.length === 0) throw new AnnouncementsBranchNotFoundException();
      }
      const ver = await this.getCacheVersion(gymId);
      const searchHash = query.search
        ? createHash('sha256').update(query.search).digest('hex').slice(0, 16)
        : 'all';
      const cacheKey = this.redisCache.buildKey(
        ANNOUNCEMENTS_CACHE_CONFIG.NAMESPACE,
        gymId,
        `list:${ver}:${query.page}:${query.limit}:${query.status ?? 'ALL'}:${query.priority ?? 'ALL'}:${branchId ?? 'ALL'}:${searchHash}`,
      );
      const cached = await this.redisCache.get<{ data: AnnouncementListResult['data']; meta: AnnouncementListResult['meta'] }>(cacheKey);
      if (cached.status === CACHE_HEADER_VALUES.HIT && cached.value) {
        return { success: true, message: ANNOUNCEMENTS_MESSAGES.LIST_FETCHED, ...cached.value, requestId };
      }

      const { rows, total } = await this.readRepo.findPaginated({
        gymId,
        branchId,
        status: query.status,
        priority: query.priority,
        search: query.search,
        page: query.page,
        limit: query.limit,
      });
      const totalPages = Math.max(1, Math.ceil(total / query.limit));
      const payload = {
        data: rows.map(mapAnnouncementRow),
        meta: {
          total,
          page: query.page,
          limit: query.limit,
          totalPages,
          hasNextPage: query.page < totalPages,
          hasPrevPage: query.page > 1,
        },
      };
      await this.redisCache.set(cacheKey, payload, ANNOUNCEMENTS_CACHE_CONFIG.TTL_SECONDS);
      return { success: true, message: ANNOUNCEMENTS_MESSAGES.LIST_FETCHED, ...payload, requestId };
    } catch (error) {
      if (error instanceof AnnouncementsInvalidIdException || error instanceof AnnouncementsBranchNotFoundException) throw error;
      this.logger.error(`Announcements list failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new AnnouncementsQueryFailedException();
    }
  }

  async fetchKpis(): Promise<AnnouncementKpiResult> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const ver = await this.getCacheVersion(gymId);
      const cacheKey = this.redisCache.buildKey(ANNOUNCEMENTS_CACHE_CONFIG.NAMESPACE, gymId, `kpi:${ver}`);
      const cached = await this.redisCache.get<AnnouncementKpiDto>(cacheKey);
      if (cached.status === CACHE_HEADER_VALUES.HIT && cached.value) {
        return { success: true, message: ANNOUNCEMENTS_MESSAGES.KPIS_FETCHED, data: cached.value, requestId };
      }
      const data = mapAnnouncementKpis(await this.readRepo.aggregateKpis(gymId));
      await this.redisCache.set(cacheKey, data, ANNOUNCEMENTS_CACHE_CONFIG.TTL_SECONDS);
      return { success: true, message: ANNOUNCEMENTS_MESSAGES.KPIS_FETCHED, data, requestId };
    } catch (error) {
      this.logger.error(`Announcements KPI failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new AnnouncementsQueryFailedException();
    }
  }

  async fetchBranchOptions(): Promise<{ success: true; message: string; data: Array<{ id: string; name: string }>; requestId: string }> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const data = await this.readRepo.findAllActiveBranches(gymId);
      return { success: true, message: 'Branches fetched successfully.', data, requestId };
    } catch (error) {
      this.logger.error(`Announcements branches failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new AnnouncementsQueryFailedException();
    }
  }
}
