// RESPONSIBILITY: Orchestrates idempotent trainer password rotation with constant-time verify and session revocation (Rules 8A.1, 8B, 35, 52, 103).
// FLOW: CommandController -> Orchestrator -> IdempotencyService(MASTER_DB) -> UnitOfWork(MASTER_DB) -> WriteRepo -> ApiSuccess<null>.

import { BadRequestException, HttpStatus, Injectable, Logger } from '@nestjs/common';

import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import {
  TRAINER_SECURITY_ENDPOINTS,
  TRAINER_SECURITY_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-constants/trainer-account-security.constants';
import {
  TrainerAccountSecurityInvalidPasswordException,
  TrainerAccountSecurityNotFoundException,
  TrainerAccountSecurityPasswordMismatchException,
  TrainerAccountSecurityPasswordUnchangedException,
} from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-exceptions/trainer-account-security.exceptions';
import { TrainerAccountSecurityReadRepository } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-repositories/trainer-account-security-read.repository';
import { TrainerAccountSecurityWriteRepository } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-repositories/trainer-account-security-write.repository';
import {
  DUMMY_TRAINER_SCRYPT_HASH,
  TrainerAccountSecurityCryptoService,
} from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-services/trainer-account-security-crypto.service';

import type { UpdateTrainerAccountSecurityPasswordDto } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-dto/trainer-account-security-write.dto';
import type { TrainerSecurityCommandResult } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-types/trainer-account-security.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Orchestrator owning atomic, idempotent password updates strictly on MASTER_DB (returns data: null for FE Zod parity). */
@Injectable()
export class TrainerAccountSecurityOrchestratorService {
  private readonly logger = new Logger(TrainerAccountSecurityOrchestratorService.name);

  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: TrainerAccountSecurityReadRepository,
    private readonly writeRepo: TrainerAccountSecurityWriteRepository,
    private readonly cryptoService: TrainerAccountSecurityCryptoService,
  ) {}

  /** Verifies current password, hashes new password with scrypt, revokes other sessions, and returns data: null. */
  async updatePassword(
    actor: AuthenticatedActor,
    dto: UpdateTrainerAccountSecurityPasswordDto,
    idempotencyKey: string | undefined,
  ): Promise<TrainerSecurityCommandResult<null>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const requestId = this.tenantContext.getRequestId();
    const ipAddress = getCurrentRequestContext()?.client.ipAddress ?? null;
    const dataSource = await this.masterDb.getDataSource();
    const fingerprint = this.buildPayloadFingerprint(actor.userId, dto);

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: gymId,
        endpoint: TRAINER_SECURITY_ENDPOINTS.UPDATE_PASSWORD,
        idempotencyKey,
        payload: fingerprint,
      },
      async () => {
        this.assertPasswordConstraints(dto);
        await this.verifyCurrentPassword(actor.userId, gymId, branchId, dto.currentPassword);
        const newPasswordHash = await this.cryptoService.hashPassword(dto.newPassword);
        const revokedCount = await this.unitOfWork.execute(dataSource, (session) =>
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
        this.logger.log({
          context: TrainerAccountSecurityOrchestratorService.name,
          requestId,
          tenantId: gymId,
          action: 'PASSWORD_UPDATED',
          revokedOtherSessions: revokedCount,
        });
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true as const,
            message: TRAINER_SECURITY_MESSAGES.PASSWORD_UPDATED,
            data: null,
            requestId,
          },
        };
      },
    );
  }

  /** Builds SHA-256 digested idempotency fingerprint so plaintext passwords never enter idempotency_keys. */
  private buildPayloadFingerprint(
    userId: string,
    dto: UpdateTrainerAccountSecurityPasswordDto,
  ): Record<string, string | null> {
    return {
      currentDigest: this.cryptoService.sha256Digest(`${userId}\u0000${dto.currentPassword}`),
      newDigest: this.cryptoService.sha256Digest(`${userId}\u0000${dto.newPassword}`),
      confirmDigest:
        dto.confirmPassword !== undefined
          ? this.cryptoService.sha256Digest(`${userId}\u0000${dto.confirmPassword}`)
          : null,
    };
  }

  /** Rejects optional confirmPassword mismatch and identical newPassword === currentPassword. */
  private assertPasswordConstraints(dto: UpdateTrainerAccountSecurityPasswordDto): void {
    if (dto.confirmPassword !== undefined && dto.confirmPassword !== dto.newPassword) {
      throw new TrainerAccountSecurityPasswordMismatchException();
    }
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
    if (dto.newPassword === dto.currentPassword) {
      throw new TrainerAccountSecurityPasswordUnchangedException();
    }
  }

  /** Constant-time password verification with dummy hash execution when account lookup misses. */
  private async verifyCurrentPassword(
    userId: string,
    gymId: string,
    branchId: string | null,
    suppliedPassword: string,
  ): Promise<void> {
    const credentials = await this.readRepo.findCredentialsByUserAndScope(
      userId,
      gymId,
      branchId,
    );
    const valid = await this.cryptoService.verifyPassword(
      suppliedPassword,
      credentials ? credentials.password_hash : DUMMY_TRAINER_SCRYPT_HASH,
    );
    if (!credentials) {
      throw new TrainerAccountSecurityNotFoundException();
    }
    if (!valid) {
      throw new TrainerAccountSecurityInvalidPasswordException();
    }
  }
}
