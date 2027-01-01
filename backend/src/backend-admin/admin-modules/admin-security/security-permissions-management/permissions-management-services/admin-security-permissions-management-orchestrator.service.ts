// RESPONSIBILITY: Orchestrates idempotent, audited per-staff permission overrides & resets inside UnitOfWork (Rules 8A.1, 8B, 83, 103, 106).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork -> self/role guards -> WriteRepo -> afterCommit cache invalidation.

import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  PERMISSIONS_CACHE_CONFIG,
  PERMISSIONS_MANAGEMENT_EVENTS,
} from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-constants/admin-security-permissions-management.constants';
import {
  assertCanMutateStaffPermissions,
  isSupportedPermissionKey,
} from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-domain/admin-security-permissions-management.domain';
import {
  AdminPermissionsInvalidStaffIdException,
  AdminPermissionsStaffNotFoundException,
  AdminPermissionsUnsupportedKeyException,
  AdminPermissionsUpdateFailedException,
} from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-exceptions/admin-security-permissions-management.exceptions';
import { mapSingleStaffOverridesMap } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-mappers/admin-security-permissions-management.mapper';
import { AdminSecurityPermissionsManagementReadRepository } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-repositories/admin-security-permissions-management-read.repository';
import { AdminSecurityPermissionsManagementWriteRepository } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-repositories/admin-security-permissions-management-write.repository';

import type { UpdateStaffPermissionDto } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-dto/admin-security-permissions-management.dto';
import type {
  IdempotentPermissionsResult,
  StaffOverrideWire,
} from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-types/admin-security-permissions-management.types';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Transactional command orchestrator enforcing self-modification ban, 19-key catalog, and idempotency. */
@Injectable()
export class AdminSecurityPermissionsManagementOrchestratorService {
  private readonly logger = new Logger(AdminSecurityPermissionsManagementOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly redisCache: RedisCacheService,
    private readonly readRepo: AdminSecurityPermissionsManagementReadRepository,
    private readonly writeRepo: AdminSecurityPermissionsManagementWriteRepository,
  ) {}

  /** Updates one permission override for a target staff member atomically and idempotently. */
  async updateStaffPermission(
    staffId: string,
    dto: UpdateStaffPermissionDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotentPermissionsResult<StaffOverrideWire>> {
    const actor = this.tenantContext.requireActor();
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    this.assertValidStaffId(staffId);
    if (!isSupportedPermissionKey(dto.permission)) {
      throw new AdminPermissionsUnsupportedKeyException();
    }

    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    const cacheKeys = this.buildGymCacheKeys(gymId);

    try {
      return await this.idempotency.executeOnce(
        {
          dataSource,
          actorId: actor.userId,
          tenantScope: `GYM:${gymId}`,
          endpoint: `PATCH /api/v1/admin/permissions/${staffId}`,
          idempotencyKey,
          payload: { permission: dto.permission, enabled: dto.enabled },
        },
        async () => {
          const updated = await this.unitOfWork.execute(dataSource, async (session) => {
            const staff = await this.writeRepo.lockStaffForShare(session.manager, gymId, staffId);
            if (!staff) {
              throw new AdminPermissionsStaffNotFoundException();
            }
            const role = assertCanMutateStaffPermissions(actor.userId, staff);

            const beforeRows = await this.writeRepo.lockStaffOverrides(
              session.manager,
              gymId,
              staffId,
            );
            const oldOverrides = mapSingleStaffOverridesMap(beforeRows);
            if (oldOverrides[dto.permission] === dto.enabled) {
              return {
                staffId: staff.id,
                staffName: staff.full_name,
                role,
                overrides: oldOverrides,
              };
            }

            await this.writeRepo.upsertStaffOverride(session.manager, {
              gymId,
              branchId: staff.primary_branch_id,
              staffId,
              permissionKey: dto.permission,
              isAllowed: dto.enabled,
              actorId: actor.userId,
            });

            const afterRows = await this.readRepo.findStaffOverridesByStaffId(
              gymId,
              staffId,
              session.manager,
            );
            const newOverrides = mapSingleStaffOverridesMap(afterRows);

            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: PERMISSIONS_MANAGEMENT_EVENTS.STAFF_OVERRIDE_UPDATED,
              gymId,
              branchId: staff.primary_branch_id,
              staffId,
              actorId: actor.userId,
              actorRole: actor.role,
              correlationId: requestId,
              oldValue: { overrides: oldOverrides },
              newValue: {
                permission: dto.permission,
                enabled: dto.enabled,
                overrides: newOverrides,
              },
              eventPayload: {
                gymId,
                staffId,
                role,
                permission: dto.permission,
                enabled: dto.enabled,
              },
            });

            session.onAfterCommit(async () => {
              await this.redisCache.delMany(cacheKeys);
            });

            return {
              staffId: staff.id,
              staffName: staff.full_name,
              role,
              overrides: newOverrides,
            };
          });

          return {
            statusCode: HttpStatus.OK,
            body: {
              success: true as const,
              message: 'Permission updated successfully.',
              data: updated,
              requestId,
            },
          };
        },
      );
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      this.logger.error(
        `Permission update failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new AdminPermissionsUpdateFailedException();
    }
  }

  /** Soft-deletes all custom overrides for one staff member, reverting cleanly to role defaults. */
  async resetToDefaults(
    staffId: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotentPermissionsResult<null>> {
    const actor = this.tenantContext.requireActor();
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    this.assertValidStaffId(staffId);

    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    const cacheKeys = this.buildGymCacheKeys(gymId);

    try {
      return await this.idempotency.executeOnce(
        {
          dataSource,
          actorId: actor.userId,
          tenantScope: `GYM:${gymId}`,
          endpoint: `POST /api/v1/admin/permissions/${staffId}/reset`,
          idempotencyKey,
          payload: { action: 'RESET', staffId },
        },
        async () => {
          await this.unitOfWork.execute(dataSource, async (session) => {
            const staff = await this.writeRepo.lockStaffForShare(session.manager, gymId, staffId);
            if (!staff) {
              throw new AdminPermissionsStaffNotFoundException();
            }
            const role = assertCanMutateStaffPermissions(actor.userId, staff);

            const beforeRows = await this.writeRepo.lockStaffOverrides(
              session.manager,
              gymId,
              staffId,
            );
            const oldOverrides = mapSingleStaffOverridesMap(beforeRows);
            const resetCount = await this.writeRepo.softDeleteStaffOverrides(
              session.manager,
              gymId,
              staffId,
              actor.userId,
            );
            if (resetCount === 0) {
              return;
            }

            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: PERMISSIONS_MANAGEMENT_EVENTS.STAFF_RESET,
              gymId,
              branchId: staff.primary_branch_id,
              staffId,
              actorId: actor.userId,
              actorRole: actor.role,
              correlationId: requestId,
              oldValue: { overrides: oldOverrides },
              newValue: { resetCount, overrides: {} },
              eventPayload: { gymId, staffId, role, resetCount },
            });

            session.onAfterCommit(async () => {
              await this.redisCache.delMany(cacheKeys);
            });
          });

          return {
            statusCode: HttpStatus.OK,
            body: {
              success: true as const,
              message: 'Permissions reset to role defaults.',
              data: null,
              requestId,
            },
          };
        },
      );
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      this.logger.error(
        `Permission reset failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new AdminPermissionsUpdateFailedException();
    }
  }

  private assertValidStaffId(staffId: string): void {
    if (!UUID_PATTERN.test(staffId)) {
      throw new AdminPermissionsInvalidStaffIdException();
    }
  }

  private buildGymCacheKeys(gymId: string): string[] {
    return [
      this.redisCache.buildKey(
        PERMISSIONS_CACHE_CONFIG.NAMESPACE,
        gymId,
        PERMISSIONS_CACHE_CONFIG.KEY_ROLE_DEFAULTS,
      ),
      this.redisCache.buildKey(
        PERMISSIONS_CACHE_CONFIG.NAMESPACE,
        gymId,
        PERMISSIONS_CACHE_CONFIG.KEY_STAFF_OVERRIDES,
      ),
    ];
  }
}
