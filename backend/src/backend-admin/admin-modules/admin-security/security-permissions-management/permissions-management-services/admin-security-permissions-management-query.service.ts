// RESPONSIBILITY: Read-only query service for role defaults and per-staff overrides with tenant cache (Rules 0G, 106).
// FLOW: QueryController -> QueryService -> RedisCacheService / ReadRepo (TENANT_DB) / CatalogRepo (MASTER_DB) -> Mapper.

import { Injectable, Logger } from '@nestjs/common';

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { PERMISSIONS_CACHE_CONFIG } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-constants/admin-security-permissions-management.constants';
import { AdminPermissionsQueryFailedException } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-exceptions/admin-security-permissions-management.exceptions';
import {
  mapRolePermissionsMatrix,
  mapStaffOverridesList,
} from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-mappers/admin-security-permissions-management.mapper';
import { AdminSecurityPermissionsManagementCatalogRepository } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-repositories/admin-security-permissions-management-catalog.repository';
import { AdminSecurityPermissionsManagementReadRepository } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-repositories/admin-security-permissions-management-read.repository';

import type {
  RolePermissionsWire,
  StaffOverrideWire,
} from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-types/admin-security-permissions-management.types';

/** Fail-closed query service strictly scoped to verified JWT `gymId`. */
@Injectable()
export class AdminSecurityPermissionsManagementQueryService {
  private readonly logger = new Logger(AdminSecurityPermissionsManagementQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminSecurityPermissionsManagementReadRepository,
    private readonly catalogRepo: AdminSecurityPermissionsManagementCatalogRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  /** Loads MASTER_DB role defaults merged with TENANT_DB role overrides (zero fake rows). */
  async fetchPermissions(): Promise<RolePermissionsWire[]> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const cacheKey = this.redisCache.buildKey(
      PERMISSIONS_CACHE_CONFIG.NAMESPACE,
      gymId,
      PERMISSIONS_CACHE_CONFIG.KEY_ROLE_DEFAULTS,
    );

    try {
      const cached = await this.redisCache.get<RolePermissionsWire[]>(cacheKey);
      if (cached.status === CACHE_HEADER_VALUES.HIT && cached.value) {
        return cached.value;
      }

      const [catalogRows, tenantRoleOverrides] = await Promise.all([
        this.catalogRepo.findRolePermissionDefaults(),
        this.readRepo.findRoleOverridesByGym(gymId),
      ]);
      const matrix = mapRolePermissionsMatrix(catalogRows, tenantRoleOverrides);
      await this.redisCache.set(cacheKey, matrix, PERMISSIONS_CACHE_CONFIG.TTL_SECONDS);
      return matrix;
    } catch (error) {
      this.logger.error(
        `Role permissions query failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new AdminPermissionsQueryFailedException();
    }
  }

  /** Loads active per-staff overrides for the authenticated gym. */
  async fetchOverrides(): Promise<StaffOverrideWire[]> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const cacheKey = this.redisCache.buildKey(
      PERMISSIONS_CACHE_CONFIG.NAMESPACE,
      gymId,
      PERMISSIONS_CACHE_CONFIG.KEY_STAFF_OVERRIDES,
    );

    try {
      const cached = await this.redisCache.get<StaffOverrideWire[]>(cacheKey);
      if (cached.status === CACHE_HEADER_VALUES.HIT && cached.value) {
        return cached.value;
      }

      const rows = await this.readRepo.findStaffOverridesByGym(gymId);
      const list = mapStaffOverridesList(rows);
      await this.redisCache.set(cacheKey, list, PERMISSIONS_CACHE_CONFIG.TTL_SECONDS);
      return list;
    } catch (error) {
      this.logger.error(
        `Staff overrides query failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new AdminPermissionsQueryFailedException();
    }
  }
}
