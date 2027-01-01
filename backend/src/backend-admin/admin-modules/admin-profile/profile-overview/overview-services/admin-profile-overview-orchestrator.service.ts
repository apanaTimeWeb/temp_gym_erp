// RESPONSIBILITY: Atomic idempotent orchestrator for updateProfile and updatePassword (Rules 8A.1, 35, 52, 103).
// FLOW: CommandController -> Orchestrator -> IdempotencyService(SHA-256 digests) -> UnitOfWork(MASTER_DB) -> onAfterCommit cache invalidate.

import { BadRequestException, HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';

import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  ADMIN_PROFILE_CACHE_CONFIG,
  ADMIN_PROFILE_MESSAGES,
} from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-constants/admin-profile-overview.constants';
import { assertValidProfilePhone } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-domain/admin-profile-overview.domain';
import {
  AdminProfileInvalidPasswordException,
  AdminProfileInvalidPhoneException,
  AdminProfileNotFoundException,
  AdminProfileOperationFailedException,
  AdminProfilePasswordMismatchException,
  AdminProfilePasswordUnchangedException,
} from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-exceptions/admin-profile-overview.exceptions';
import { mapAdminProfileData } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-mappers/admin-profile-overview.mapper';
import { AdminProfileOverviewReadRepository } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-repositories/admin-profile-overview-read.repository';
import { AdminProfileOverviewWriteRepository } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-repositories/admin-profile-overview-write.repository';
import {
  AdminProfileOverviewCryptoService,
  DUMMY_PROFILE_SCRYPT_HASH,
} from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-services/admin-profile-overview-crypto.service';

import type {
  UpdateAdminPasswordDto,
  UpdateAdminProfileDto,
} from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-dto/admin-profile-overview.dto';
import type {
  AdminPasswordResult,
  AdminProfileResult,
} from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-types/admin-profile-overview.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Orchestrator protecting self-service profile updates & password rotation with Rule 103 idempotency. */
@Injectable()
export class AdminProfileOverviewOrchestratorService {
  private readonly logger = new Logger(AdminProfileOverviewOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly readRepo: AdminProfileOverviewReadRepository,
    private readonly writeRepo: AdminProfileOverviewWriteRepository,
    private readonly cryptoService: AdminProfileOverviewCryptoService,
    private readonly redisCache: RedisCacheService,
  ) {}

  private async invalidateCache(gymId: string, userId: string): Promise<void> {
    const cacheKey = this.redisCache.buildKey(ADMIN_PROFILE_CACHE_CONFIG.NAMESPACE, gymId, userId);
    await this.redisCache.delMany([cacheKey]);
  }

  async updateProfile(
    actor: AuthenticatedActor,
    dto: UpdateAdminProfileDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<AdminProfileResult>> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const ctx = getCurrentRequestContext();
    const phone = assertValidProfilePhone(dto.phone);
    const fullName = dto.name.trim();
    const dataSource = await this.masterDb.getDataSource();

    return this.idempotency.executeOnce<AdminProfileResult>(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: gymId,
        endpoint: 'POST /api/v1/admin/adminProfile/updateProfile',
        idempotencyKey,
        payload: { name: fullName, phone },
      },
      async () => {
        try {
          const updated = await this.unitOfWork.execute(dataSource, async (session) => {
            const row = await this.writeRepo.updateProfile(session.manager, {
              userId: actor.userId,
              gymId,
              fullName,
              phone,
              correlationId: requestId,
              ipAddress: ctx?.client.ipAddress ?? null,
            });
            session.onAfterCommit(() => this.invalidateCache(gymId, actor.userId));
            return row;
          });
          const branchName = await this.readRepo.findBranchName(gymId, updated.branchId);
          return {
            statusCode: HttpStatus.OK,
            body: {
              success: true,
              message: ADMIN_PROFILE_MESSAGES.UPDATE_OK,
              data: mapAdminProfileData(updated, branchName),
              requestId,
            },
          };
        } catch (error) {
          if (error instanceof AdminProfileInvalidPhoneException || error instanceof AdminProfileNotFoundException) {
            throw error;
          }
          this.logger.error(`Admin profile update failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
          throw new AdminProfileOperationFailedException();
        }
      },
    );
  }

  async updatePassword(
    actor: AuthenticatedActor,
    dto: UpdateAdminPasswordDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<AdminPasswordResult>> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const ctx = getCurrentRequestContext();
    const dataSource = await this.masterDb.getDataSource();
    const fingerprint = {
      currentDigest: this.cryptoService.sha256Digest(`${actor.userId}\u0000${dto.currentPassword}`),
      newDigest: this.cryptoService.sha256Digest(`${actor.userId}\u0000${dto.newPassword}`),
      confirmDigest: this.cryptoService.sha256Digest(`${actor.userId}\u0000${dto.confirmPassword}`),
    };

    return this.idempotency.executeOnce<AdminPasswordResult>(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: gymId,
        endpoint: 'POST /api/v1/admin/adminProfile/updatePassword',
        idempotencyKey,
        payload: fingerprint,
      },
      async () => {
        try {
          if (dto.newPassword !== dto.confirmPassword) throw new AdminProfilePasswordMismatchException();
          if (
            dto.newPassword.length < 8 ||
            !/[a-z]/.test(dto.newPassword) ||
            !/[A-Z]/.test(dto.newPassword) ||
            !/\d/.test(dto.newPassword) ||
            !/[^A-Za-z0-9]/.test(dto.newPassword)
          ) {
            throw new BadRequestException({
              message: 'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.',
              error: 'VALIDATION_ERROR',
              errorCode: 'PASSWORD.POLICY.WEAK',
              statusCode: HttpStatus.BAD_REQUEST,
            });
          }
          const creds = await this.readRepo.findCredentialsByUserAndGym(actor.userId, gymId);
          const valid = await this.cryptoService.verifyPassword(
            dto.currentPassword,
            creds ? creds.passwordHash : DUMMY_PROFILE_SCRYPT_HASH,
          );
          if (!creds) throw new AdminProfileNotFoundException();
          if (!valid) throw new AdminProfileInvalidPasswordException();
          if (dto.newPassword === dto.currentPassword) throw new AdminProfilePasswordUnchangedException();

          const newPasswordHash = await this.cryptoService.hashPassword(dto.newPassword);
          await this.unitOfWork.execute(dataSource, (session) =>
            this.writeRepo.updatePasswordAndRevokeOtherSessions(session.manager, {
              userId: actor.userId,
              gymId,
              currentSessionId: actor.deviceSessionId,
              newPasswordHash,
              correlationId: requestId,
              ipAddress: ctx?.client.ipAddress ?? null,
            }),
          );
          return {
            statusCode: HttpStatus.OK,
            body: { success: true, message: ADMIN_PROFILE_MESSAGES.PASSWORD_UPDATED_OK, data: null, requestId },
          };
        } catch (error) {
          if (error instanceof HttpException) { throw error; }
          this.logger.error(`Admin password update failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
          throw new AdminProfileOperationFailedException();
        }
      },
    );
  }
}
