// RESPONSIBILITY: Read-only query service for gym settings (masked + Redis cached) and role permissions (Rules 0G, 35, 53, 106).
// FLOW: QueryController -> QueryService -> RedisCacheService / ReadRepo (TENANT_DB) / RolesReferenceRepo (MASTER_DB) -> Mapper.

import { Injectable, Logger } from '@nestjs/common';

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { SETTINGS_CACHE_CONFIG } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-constants/admin-settings-management.constants';
import { AdminSettingsQueryFailedException } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-exceptions/admin-settings-management.exceptions';
import {
  mapRolePermissionReference,
  mapSettingRowsToPayload,
} from '@/backend-admin/admin-modules/admin-settings/settings-management/management-mappers/admin-settings-management.mapper';
import { AdminSettingsManagementReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-repositories/admin-settings-management-read.repository';
import { AdminSettingsManagementRolesReferenceRepository } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-repositories/admin-settings-management-roles-reference.repository';

import type {
  AdminSettingsPayload,
  SettingsRolePermissionReferenceWire,
} from '@/backend-admin/admin-modules/admin-settings/settings-management/management-types/admin-settings-management.types';

/** Read-only query service enforcing tenant scoping, secret masking, and fail-closed error handling. */
@Injectable()
export class AdminSettingsManagementQueryService {
  private readonly logger = new Logger(AdminSettingsManagementQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminSettingsManagementReadRepository,
    private readonly rolesRefRepo: AdminSettingsManagementRolesReferenceRepository,
    private readonly encryption: AesEncryptionService,
    private readonly redisCache: RedisCacheService,
  ) {}

  /** Loads all 6 settings sections for the authenticated gym (secrets always decrypted-then-masked). */
  async fetchSettings(): Promise<AdminSettingsPayload> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const cacheKey = this.redisCache.buildKey(
      SETTINGS_CACHE_CONFIG.NAMESPACE,
      gymId,
      SETTINGS_CACHE_CONFIG.KEY_SETTINGS,
    );

    try {
      const cached = await this.redisCache.get<AdminSettingsPayload>(cacheKey);
      if (cached.status === CACHE_HEADER_VALUES.HIT && cached.value) {
        return cached.value;
      }

      const rows = await this.readRepo.findAllActiveByGym(gymId);
      const payload = mapSettingRowsToPayload(rows, (cipher) => this.encryption.decrypt(cipher));
      // Only masked wire payloads enter Redis — never plaintext secrets or ciphertext.
      await this.redisCache.set(cacheKey, payload, SETTINGS_CACHE_CONFIG.TTL_SECONDS);
      return payload;
    } catch (error) {
      this.logger.error(
        `Settings query failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new AdminSettingsQueryFailedException();
    }
  }

  /** Loads role defaults from MASTER_DB and tenant overrides from TENANT_DB without cross-DB joins. */
  async fetchRolesPermissions(): Promise<SettingsRolePermissionReferenceWire> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const [defaults, gymName, overrides] = await Promise.all([
        this.rolesRefRepo.findTenantRoleDefaults(),
        this.rolesRefRepo.findGymNameById(gymId),
        this.readRepo.findActiveRoleOverridesByGym(gymId),
      ]);
      return mapRolePermissionReference(gymId, gymName, defaults, overrides);
    } catch (error) {
      this.logger.error(
        `Roles-permissions query failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new AdminSettingsQueryFailedException();
    }
  }
}
