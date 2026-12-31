// RESPONSIBILITY: Orchestrates idempotent profile updates and password rotation with session revocation (Rules 8A.1, 8B, 35, 46, 52, 103).
// FLOW: CommandController -> Orchestrator -> IdempotencyService(MASTER_DB) -> UnitOfWork(MASTER_DB) -> WriteRepo -> QueryService.

import { BadRequestException, HttpStatus, Injectable } from '@nestjs/common';

import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { normalizePhone, sanitizePlainText } from '@/core/utils/sanitization.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import {
  MANAGER_PROFILE_BOUNDS,
  MANAGER_PROFILE_ENDPOINTS,
  MANAGER_PROFILE_MESSAGES,
} from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-constants/manager-profile-and-security.constants';
import {
  ManagerProfileInvalidNameException,
  ManagerProfileInvalidPasswordException,
  ManagerProfileInvalidPhoneException,
  ManagerProfileNotFoundException,
  ManagerProfilePasswordMismatchException,
  ManagerProfilePasswordUnchangedException,
} from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-exceptions/manager-profile-and-security.exceptions';
import { ManagerProfileAndSecurityReadRepository } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-repositories/manager-profile-and-security-read.repository';
import { ManagerProfileAndSecurityWriteRepository } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-repositories/manager-profile-and-security-write.repository';
import {
  DUMMY_MANAGER_SCRYPT_HASH,
  ManagerProfileAndSecurityCryptoService,
} from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-services/manager-profile-and-security-crypto.service';
import { ManagerProfileAndSecurityQueryService } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-services/manager-profile-and-security-query.service';

import type {
  UpdateManagerPasswordDto,
  UpdateManagerProfileDto,
} from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-dto/manager-profile-and-security-write.dto';
import type {
  ManagerPasswordUpdateWireData,
  ManagerProfileCommandResult,
  ManagerProfileWireData,
  StoredProfileIdempotencyMeta,
} from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-types/manager-profile-and-security.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Orchestrator owning authenticated manager personal-profile updates and password rotation. */
@Injectable()
export class ManagerProfileAndSecurityOrchestratorService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: ManagerProfileAndSecurityReadRepository,
    private readonly writeRepo: ManagerProfileAndSecurityWriteRepository,
    private readonly cryptoService: ManagerProfileAndSecurityCryptoService,
    private readonly queryService: ManagerProfileAndSecurityQueryService,
  ) {}

  /** Sanitizes name/phone, enforces normalized DB length, updates MASTER_DB atomically, and returns fresh profile. */
  async updateProfile(
    actor: AuthenticatedActor,
    dto: UpdateManagerProfileDto,
    idempotencyKey: string | undefined,
  ): Promise<ManagerProfileCommandResult<ManagerProfileWireData>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ipAddress = getCurrentRequestContext()?.client.ipAddress ?? null;
    const sanitizedName = sanitizePlainText(dto.name);
    const normalizedPhone = normalizePhone(dto.phone);
    this.assertNormalizedBounds(sanitizedName, normalizedPhone);

    const dataSource = await this.masterDb.getDataSource();
    const outcome = await this.idempotency.executeOnce<StoredProfileIdempotencyMeta>(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: gymId,
        endpoint: MANAGER_PROFILE_ENDPOINTS.UPDATE_PROFILE,
        idempotencyKey,
        payload: { name: sanitizedName, phone: normalizedPhone },
      },
      async () => {
        const updatedAt = await this.unitOfWork.execute(dataSource, (session) =>
          this.writeRepo.updateProfile(session.manager, {
            userId: actor.userId,
            gymId,
            branchId,
            fullName: sanitizedName,
            phone: normalizedPhone,
            correlationId: requestId,
            ipAddress,
          }),
        );
        return { statusCode: HttpStatus.OK, body: { userId: actor.userId, updatedAt } };
      },
    );

    const profile = await this.queryService.getProfile(actor.userId);
    return {
      replayed: outcome.replayed,
      statusCode: HttpStatus.OK,
      body: {
        success: true,
        message: MANAGER_PROFILE_MESSAGES.UPDATED,
        data: profile,
        requestId,
      },
    };
  }

  /** Verifies current password, validates confirmation, hashes via scrypt, and revokes other active sessions. */
  async updatePassword(
    actor: AuthenticatedActor,
    dto: UpdateManagerPasswordDto,
    idempotencyKey: string | undefined,
  ): Promise<ManagerProfileCommandResult<ManagerPasswordUpdateWireData>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ipAddress = getCurrentRequestContext()?.client.ipAddress ?? null;
    const dataSource = await this.masterDb.getDataSource();

    const fingerprint = {
      currentDigest: this.cryptoService.sha256Digest(`${actor.userId}\u0000${dto.currentPassword}`),
      newDigest: this.cryptoService.sha256Digest(`${actor.userId}\u0000${dto.newPassword}`),
      confirmDigest: this.cryptoService.sha256Digest(`${actor.userId}\u0000${dto.confirmPassword}`),
    };

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: gymId,
        endpoint: MANAGER_PROFILE_ENDPOINTS.UPDATE_PASSWORD,
        idempotencyKey,
        payload: fingerprint,
      },
      async () => {
        if (dto.newPassword !== dto.confirmPassword) {
          throw new ManagerProfilePasswordMismatchException();
        }
        this.assertPasswordComplexity(dto.newPassword);
        await this.verifyCurrentPassword(actor.userId, gymId, branchId, dto.currentPassword);
        if (dto.newPassword === dto.currentPassword) {
          throw new ManagerProfilePasswordUnchangedException();
        }

        const newPasswordHash = await this.cryptoService.hashPassword(dto.newPassword);
        const revokedOtherSessions = await this.unitOfWork.execute(dataSource, (session) =>
          this.writeRepo.updatePasswordAndRevokeOtherSessions(session.manager, {
            userId: actor.userId,
            gymId,
            branchId,
            currentSessionId: actor.deviceSessionId,
            newPasswordHash,
            correlationId: requestId,
            ipAddress,
          }),
        );

        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true as const,
            message: MANAGER_PROFILE_MESSAGES.PASSWORD_UPDATED,
            data: { updated: true as const, revokedOtherSessions },
            requestId,
          },
        };
      },
    );
  }

  private assertPasswordComplexity(password: string): void {
    const strong =
      password.length >= 8 &&
      /[a-z]/.test(password) &&
      /[A-Z]/.test(password) &&
      /\d/.test(password) &&
      /[^A-Za-z0-9]/.test(password);
    if (!strong) {
      throw new BadRequestException({
        message: 'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.',
        error: 'VALIDATION_ERROR',
        errorCode: 'PASSWORD.POLICY.WEAK',
        statusCode: HttpStatus.BAD_REQUEST,
      });
    }
  }

  private assertNormalizedBounds(name: string, phone: string): void {
    if (name.length < MANAGER_PROFILE_BOUNDS.NAME_MIN) {
      throw new ManagerProfileInvalidNameException();
    }
    const digitCount = phone.replace(/\D/g, '').length;
    if (
      digitCount < MANAGER_PROFILE_BOUNDS.PHONE_NORMALIZED_MIN ||
      phone.length > MANAGER_PROFILE_BOUNDS.PHONE_NORMALIZED_MAX
    ) {
      throw new ManagerProfileInvalidPhoneException();
    }
  }

  private async verifyCurrentPassword(
    userId: string,
    gymId: string,
    branchId: string,
    suppliedPassword: string,
  ): Promise<void> {
    const credentials = await this.readRepo.findCredentialsByUserAndScope(userId, gymId, branchId);
    const valid = await this.cryptoService.verifyPassword(
      suppliedPassword,
      credentials ? credentials.password_hash : DUMMY_MANAGER_SCRYPT_HASH,
    );
    if (!credentials) {
      throw new ManagerProfileNotFoundException();
    }
    if (!valid) {
      throw new ManagerProfileInvalidPasswordException();
    }
  }
}
