// RESPONSIBILITY: Read-only query service for GET /api/v1/admin/adminProfile/fetchProfile with Redis caching & masked RAG.
// FLOW: QueryController -> QueryService -> RedisCacheService -> ReadRepository(MASTER_DB + TENANT_DB) -> Mapper/RAG.

import { Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  ADMIN_PROFILE_CACHE_CONFIG,
  ADMIN_PROFILE_MESSAGES,
} from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-constants/admin-profile-overview.constants';
import {
  AdminProfileNotFoundException,
  AdminProfileOperationFailedException,
} from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-exceptions/admin-profile-overview.exceptions';
import { formatAdminProfileAsRag } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-mappers/admin-profile-overview-rag.mapper';
import { mapAdminProfileData } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-mappers/admin-profile-overview.mapper';
import { AdminProfileOverviewReadRepository } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-repositories/admin-profile-overview-read.repository';

import type { AdminProfileQueryDto } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-dto/admin-profile-overview.dto';
import type { AdminProfileResult } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-types/admin-profile-overview.types';

/** Read-only service returning sanitized authenticated admin profile (never password hashes). */
@Injectable()
export class AdminProfileOverviewQueryService {
  private readonly logger = new Logger(AdminProfileOverviewQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminProfileOverviewReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  async fetchProfile(userId: string, query: AdminProfileQueryDto): Promise<AdminProfileResult | string> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const cacheKey = this.redisCache.buildKey(ADMIN_PROFILE_CACHE_CONFIG.NAMESPACE, gymId, userId);
      const cached = await this.redisCache.get<AdminProfileResult>(cacheKey);
      let payload = cached.status === 'HIT' ? cached.value : null;
      if (!payload) {
        const row = await this.readRepo.findProfileByUserAndGym(userId, gymId);
        if (!row) throw new AdminProfileNotFoundException();
        const branchName = await this.readRepo.findBranchName(gymId, row.branchId);
        payload = {
          success: true,
          message: ADMIN_PROFILE_MESSAGES.FETCH_OK,
          data: mapAdminProfileData(row, branchName),
          requestId,
        };
        await this.redisCache.set(cacheKey, payload, ADMIN_PROFILE_CACHE_CONFIG.TTL_SECONDS);
      }
      if (query.format === 'rag') return formatAdminProfileAsRag(payload.data);
      return { ...payload, requestId };
    } catch (error) {
      if (error instanceof AdminProfileNotFoundException) throw error;
      this.logger.error(`Admin profile fetch failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new AdminProfileOperationFailedException();
    }
  }
}
