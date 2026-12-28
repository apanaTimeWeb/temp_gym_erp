// RESPONSIBILITY: Read-side service assembling manager business settings with tenant-scoped versioned caching (Rules 0G, 71, 106).
// FLOW: QueryController -> QueryService -> ReadRepo/RedisCacheService -> Mapper -> ManagerAllSettingsWire.

import { Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { BUSINESS_SETTINGS_CACHE_CONFIG } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-constants/manager-business-settings.constants';
import { BusinessSettingsQueryFailedException } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-exceptions/manager-business-settings.exceptions';
import { mapRowsToBusinessSettings } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-mappers/manager-business-settings.mapper';
import { ManagerBusinessSettingsReadRepository } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-repositories/manager-business-settings-read.repository';

import type { ManagerAllSettingsWire } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-types/manager-business-settings.types';

/** Read-only query service scoped strictly to verified JWT gymId. */
@Injectable()
export class ManagerBusinessSettingsQueryService {
  private readonly logger = new Logger(ManagerBusinessSettingsQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: ManagerBusinessSettingsReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  /** Fetches complete ManagerAllSettings merging persisted sections over honest defaults. */
  async getSettings(): Promise<ManagerAllSettingsWire> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const verKey = this.redisCache.buildKey(
        BUSINESS_SETTINGS_CACHE_CONFIG.NAMESPACE,
        gymId,
        BUSINESS_SETTINGS_CACHE_CONFIG.VERSION_KEY,
      );
      const verCached = await this.redisCache.get<string>(verKey);
      const version = verCached.status === 'HIT' && verCached.value ? verCached.value : 'v0';
      const cacheKey = this.redisCache.buildKey(
        BUSINESS_SETTINGS_CACHE_CONFIG.NAMESPACE,
        gymId,
        `all:${version}`,
      );
      const cached = await this.redisCache.get<ManagerAllSettingsWire>(cacheKey);
      if (cached.status === 'HIT' && cached.value) return cached.value;

      const rows = await this.readRepo.findAllSections(gymId);
      const data = mapRowsToBusinessSettings(rows);
      await this.redisCache.set(cacheKey, data, BUSINESS_SETTINGS_CACHE_CONFIG.TTL_SECONDS);
      return data;
    } catch (error) {
      this.logger.error(
        `Business settings read failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new BusinessSettingsQueryFailedException();
    }
  }
}
