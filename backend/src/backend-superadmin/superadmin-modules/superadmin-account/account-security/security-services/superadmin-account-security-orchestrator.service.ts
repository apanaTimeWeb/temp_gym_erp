// RESPONSIBILITY: Orchestrates idempotent password rotation (revoking other sessions) and 2FA toggle (Rules 8A.1, 8B, 35, 52, 54, 103).
// FLOW: CommandController -> Orchestrator -> IdempotencyService (digests only) -> ReadRepo -> Crypto -> UnitOfWork -> WriteRepo.

import { BadRequestException, ConflictException, HttpStatus, Injectable } from '@nestjs/common';

import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { SUPERADMIN_ACCOUNT_SECURITY_MESSAGES } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-constants/superadmin-account-security.constants';
import {
  SuperadminAccountSecurityInvalidPasswordException,
  SuperadminAccountSecurityNotFoundException,
  SuperadminAccountSecurityPasswordUnchangedException,
} from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-exceptions/superadmin-account-security.exceptions';
import { SuperadminAccountSecurityMapper } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-mappers/superadmin-account-security.mapper';
import { SuperadminAccountSecurityReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-repositories/superadmin-account-security-read.repository';
import { SuperadminAccountSecurityWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-repositories/superadmin-account-security-write.repository';
import {
  DUMMY_SECURITY_SCRYPT_HASH,
  SuperadminAccountSecurityCryptoService,
} from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-services/superadmin-account-security-crypto.service';

import type { SuperadminAccountSecurityToggleTwoFactorDto } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-dto/superadmin-account-security-toggle-two-factor.dto';
import type { SuperadminAccountSecurityUpdatePasswordDto } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-dto/superadmin-account-security-update-password.dto';
import type {
  SuperadminSecurityCommandResult,
  SuperadminSecurityProfileWireData,
} from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-types/superadmin-account-security.types';

/** Non-secret metadata stored in idempotency_keys.response_body for 2FA toggles (zero passwords/secrets). */
type StoredTwoFactorIdempotencyMeta = Record<string, unknown> & {
  userId: string;
  twoFactorEnabled: boolean;
};

/** Orchestrator owning authenticated Superadmin password changes and 2FA flag updates. */
@Injectable()
export class SuperadminAccountSecurityOrchestratorService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: SuperadminAccountSecurityReadRepository,
    private readonly writeRepo: SuperadminAccountSecurityWriteRepository,
    private readonly cryptoService: SuperadminAccountSecurityCryptoService,
  ) {}

  /** Returns the authenticated Superadmin's sanitized security profile (including 2FA flag). */
  async getSecurityProfile(userId: string): Promise<SuperadminSecurityProfileWireData> {
    const profileRow = await this.readRepo.findProfileByUserId(userId);
    if (!profileRow) {
      throw new SuperadminAccountSecurityNotFoundException();
    }
    return SuperadminAccountSecurityMapper.toWire(
      SuperadminAccountSecurityMapper.toDomain(profileRow),
    );
  }

  /** Verifies current password, hashes new password with scrypt, revokes other sessions, and persists atomically. */
  async updatePassword(
    userId: string,
    currentSessionId: string,
    dto: SuperadminAccountSecurityUpdatePasswordDto,
    idempotencyKey: string | undefined,
  ): Promise<SuperadminSecurityCommandResult<null>> {
    const requestId = this.tenantContext.getRequestId();
    const ctx = getCurrentRequestContext();
    const dataSource = await this.masterDb.getDataSource();
    const fingerprint = {
      currentDigest: this.cryptoService.sha256Digest(`${userId}\u0000${dto.currentPassword}`),
      newDigest: this.cryptoService.sha256Digest(`${userId}\u0000${dto.newPassword}`),
    };

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: 'PATCH /api/v1/superadmin/profile/password',
        idempotencyKey,
        payload: fingerprint,
      },
      async () => {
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
        await this.verifyPassword(userId, dto.currentPassword);
        if (dto.newPassword === dto.currentPassword) {
          throw new SuperadminAccountSecurityPasswordUnchangedException();
        }

        const newPasswordHash = await this.cryptoService.hashPassword(dto.newPassword);
        await this.unitOfWork.execute(dataSource, (session) =>
          this.writeRepo.updatePasswordAndRevokeOtherSessions(session.manager, {
            userId,
            currentSessionId,
            newPasswordHash,
            correlationId: requestId,
            ipAddress: ctx?.client.ipAddress ?? null,
          }),
        );

        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true as const,
            message: SUPERADMIN_ACCOUNT_SECURITY_MESSAGES.PASSWORD_UPDATED,
            data: null,
            requestId,
          },
        };
      },
    );
  }

  /** Verifies password, toggles mfa_enabled atomically, and returns authoritative SuperadminAccountProfileData. */
  async toggleTwoFactor(
    userId: string,
    dto: SuperadminAccountSecurityToggleTwoFactorDto,
    idempotencyKey: string | undefined,
  ): Promise<SuperadminSecurityCommandResult<SuperadminSecurityProfileWireData>> {
    const requestId = this.tenantContext.getRequestId();
    const ctx = getCurrentRequestContext();
    const dataSource = await this.masterDb.getDataSource();
    const fingerprint = {
      enabled: dto.enabled,
      passwordDigest: this.cryptoService.sha256Digest(`${userId}\u0000${dto.password}`),
    };

    const outcome = await this.idempotency.executeOnce<StoredTwoFactorIdempotencyMeta>(
      {
        dataSource,
        actorId: userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: 'PATCH /api/v1/superadmin/profile/2fa',
        idempotencyKey,
        payload: fingerprint,
      },
      async () => {
        const { mfaEnabled: previousEnabled, hasMfaSecret } = await this.verifyPasswordWithMfa(userId, dto.password);
        if (dto.enabled && !hasMfaSecret) {
          throw new ConflictException({
            message: 'Two-factor authentication cannot be enabled until a TOTP secret is enrolled for this account.',
            error: 'CONFLICT',
            errorCode: 'MFA.ENROLLMENT.REQUIRED',
            statusCode: HttpStatus.CONFLICT,
          });
        }
        await this.unitOfWork.execute(dataSource, (session) =>
          this.writeRepo.updateTwoFactorFlag(session.manager, {
            userId,
            enabled: dto.enabled,
            previousEnabled,
            correlationId: requestId,
            ipAddress: ctx?.client.ipAddress ?? null,
          }),
        );

        return {
          statusCode: HttpStatus.OK,
          body: { userId, twoFactorEnabled: dto.enabled },
        };
      },
    );

    const profileRow = await this.readRepo.findProfileByUserId(userId);
    if (!profileRow) {
      throw new SuperadminAccountSecurityNotFoundException();
    }
    const wireData = SuperadminAccountSecurityMapper.toWire(
      SuperadminAccountSecurityMapper.toDomain(profileRow),
    );
    const message = outcome.body.twoFactorEnabled
      ? SUPERADMIN_ACCOUNT_SECURITY_MESSAGES.TWO_FACTOR_ENABLED
      : SUPERADMIN_ACCOUNT_SECURITY_MESSAGES.TWO_FACTOR_DISABLED;

    return {
      replayed: outcome.replayed,
      statusCode: HttpStatus.OK,
      body: {
        success: true,
        message,
        data: wireData,
        requestId,
      },
    };
  }

  private async verifyPassword(userId: string, suppliedPassword: string): Promise<boolean> {
    return (await this.verifyPasswordWithMfa(userId, suppliedPassword)).mfaEnabled;
  }

  private async verifyPasswordWithMfa(
    userId: string,
    suppliedPassword: string,
  ): Promise<{ mfaEnabled: boolean; hasMfaSecret: boolean }> {
    const credentials = await this.readRepo.findCredentialsByUserId(userId);
    const valid = await this.cryptoService.verifyPassword(
      suppliedPassword,
      credentials ? credentials.password_hash : DUMMY_SECURITY_SCRYPT_HASH,
    );
    if (!credentials) {
      throw new SuperadminAccountSecurityNotFoundException();
    }
    if (!valid) {
      throw new SuperadminAccountSecurityInvalidPasswordException();
    }
    return {
      mfaEnabled: Boolean(credentials.mfa_enabled),
      hasMfaSecret: Boolean(credentials.mfa_secret_encrypted && credentials.mfa_secret_encrypted.trim().length > 0),
    };
  }
}
