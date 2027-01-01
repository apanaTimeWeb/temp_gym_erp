// RESPONSIBILITY: Orchestrates idempotent, atomic TENANT_DB trainer self-profile updates with AES-256-GCM encryption and redacted outbox/audit (Rules 8B, 35, 41, 46, 53, 103).
// FLOW: CommandController -> Orchestrator -> IdempotencyService(hashed PII) -> UnitOfWork(TENANT_DB) -> WriteRepo -> Mapper -> ApiSuccess.

import { createHash } from 'node:crypto';

import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { normalizePhone } from '@/core/utils/sanitization.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import {
  TRAINER_PERSONAL_PROFILE_DEFAULTS,
  TRAINER_PERSONAL_PROFILE_LIMITS,
  TRAINER_PERSONAL_PROFILE_PATTERNS,
} from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-constants/trainer-account-personal-profile.constants';
import {
  TrainerAccountPersonalProfileInvalidIfscException,
  TrainerAccountPersonalProfileInvalidPhoneException,
  TrainerAccountPersonalProfileNotFoundException,
} from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-exceptions/trainer-account-personal-profile.exceptions';
import { isMaskedPayoutEcho } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-mappers/trainer-account-personal-profile-payout-mask.mapper';
import { TrainerAccountPersonalProfileMapper } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-mappers/trainer-account-personal-profile.mapper';
import { TrainerAccountPersonalProfileReadRepository } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-repositories/trainer-account-personal-profile-read.repository';
import { TrainerAccountPersonalProfileWriteRepository } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-repositories/trainer-account-personal-profile-write.repository';

import type { TrainerAccountPersonalProfileResponseDto } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-dto/trainer-account-personal-profile-response.dto';
import type { UpdateTrainerAccountPersonalProfileDto } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-dto/trainer-account-personal-profile-write.dto';
import type {
  TrainerProfileCommandEnvelope,
  TrainerProfileJoinedRow,
  TrainerProfilePersistenceUpdate,
} from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-types/trainer-account-personal-profile.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { IdempotencyResult } from '@/infrastructure/redis/idempotency.service';

function sha256Digest(value: string): string {
  return `sha256:${createHash('sha256').update(value, 'utf8').digest('hex')}`;
}

function toStringList(raw: unknown): string[] {
  return Array.isArray(raw) ? raw.filter((item): item is string => typeof item === 'string') : [];
}

/** Coordinates idempotent, tenant-isolated personal profile updates without cross-DB transactions. */
@Injectable()
export class TrainerAccountPersonalProfileOrchestratorService {
  private readonly logger = new Logger(TrainerAccountPersonalProfileOrchestratorService.name);

  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly tenantDb: TenantDataSourceManagerService,
    private readonly tenantContext: TenantContextService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly readRepo: TrainerAccountPersonalProfileReadRepository,
    private readonly writeRepo: TrainerAccountPersonalProfileWriteRepository,
    private readonly encryption: AesEncryptionService,
  ) {}

  /**
   * Executes PATCH /api/v1/trainer/profile once per UUIDv4 Idempotency-Key.
   * Digests accountNumber and upiId before idempotency persistence so plaintext never rests in idempotency_keys.
   */
  async updateProfile(
    actor: AuthenticatedActor,
    dto: UpdateTrainerAccountPersonalProfileDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<TrainerProfileCommandEnvelope<TrainerAccountPersonalProfileResponseDto>>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const requestId = this.tenantContext.getRequestId();
    const [masterDs, tenantDs] = await Promise.all([
      this.masterDb.getDataSource(),
      this.tenantDb.getCurrentTenantDataSource(),
    ]);

    const masterIdentity = await this.readRepo.findActiveMasterIdentity(
      masterDs,
      actor.userId,
      gymId,
      branchId,
    );
    if (!masterIdentity) {
      throw new TrainerAccountPersonalProfileNotFoundException();
    }

    const sanitizedForHash = this.redactPayloadForIdempotency(dto);
    return this.idempotency.executeOnce<
      TrainerProfileCommandEnvelope<TrainerAccountPersonalProfileResponseDto>
    >(
      {
        dataSource: tenantDs,
        actorId: actor.userId,
        tenantScope: `${gymId}:${branchId ?? 'ALL'}`,
        endpoint: 'PATCH /api/v1/trainer/profile',
        idempotencyKey,
        payload: sanitizedForHash,
      },
      async () => {
        const data = await this.unitOfWork.execute(tenantDs, async (session) => {
          const locked = await this.writeRepo.lockStaffRowOrThrow(
            session.manager,
            actor.userId,
            gymId,
            branchId,
          );
          const currentJoined = await this.readRepo.findByUserIdOrThrow(
            session.manager,
            actor.userId,
            gymId,
            branchId,
          );
          const updateInput = this.buildUpdateInput(
            dto,
            locked.full_name,
            locked.phone,
            locked.bank_name,
            locked.ifsc_code,
            locked.bank_account_encrypted,
            locked.upi_id_encrypted,
            currentJoined,
            { userId: actor.userId, gymId, branchId, correlationId: requestId, ipAddress: null },
          );
          await this.writeRepo.applyProfileUpdate(session.manager, locked, currentJoined, updateInput);
          const refreshed = await this.readRepo.findByUserIdOrThrow(
            session.manager,
            actor.userId,
            gymId,
            branchId,
          );
          const decrypted = {
            accountNumber: this.safeDecrypt(refreshed.bank_account_encrypted),
            upiId: this.safeDecrypt(refreshed.upi_id_encrypted),
          };
          const domain = TrainerAccountPersonalProfileMapper.toDomain(refreshed, decrypted);
          return TrainerAccountPersonalProfileMapper.toResponseDto(domain);
        });

        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true,
            message: TRAINER_PERSONAL_PROFILE_DEFAULTS.UPDATED_MESSAGE,
            data,
            requestId,
          },
        };
      },
    );
  }

  private redactPayloadForIdempotency(
    dto: UpdateTrainerAccountPersonalProfileDto,
  ): Record<string, unknown> {
    return {
      ...dto,
      ...(dto.accountNumber !== undefined ? { accountNumber: sha256Digest(dto.accountNumber) } : {}),
      ...(dto.upiId !== undefined ? { upiId: sha256Digest(dto.upiId) } : {}),
    };
  }

  private resolveNormalizedPhone(rawPhone: string | undefined, fallback: string): string {
    if (rawPhone === undefined) {
      return fallback;
    }
    if (rawPhone.length === 0) {
      return '';
    }
    const normalized = normalizePhone(rawPhone);
    const digitsCount = normalized.replace(/\D/g, '').length;
    if (
      digitsCount < TRAINER_PERSONAL_PROFILE_LIMITS.PHONE_MIN_DIGITS ||
      normalized.length > TRAINER_PERSONAL_PROFILE_LIMITS.PHONE_MAX_STORED
    ) {
      throw new TrainerAccountPersonalProfileInvalidPhoneException();
    }
    return normalized;
  }

  private resolveEncryptedPayout(
    submitted: string | undefined,
    existingCiphertext: string | null,
  ): { ciphertext: string | null; changed: boolean } {
    if (submitted === undefined || isMaskedPayoutEcho(submitted)) {
      return { ciphertext: existingCiphertext, changed: false };
    }
    const trimmed = submitted.trim();
    if (trimmed.length === 0) {
      return { ciphertext: null, changed: existingCiphertext !== null };
    }
    return { ciphertext: this.encryption.encrypt(trimmed), changed: true };
  }

  private resolveIfsc(submitted: string | undefined, existing: string | null): string | null {
    if (submitted === undefined) {
      return existing;
    }
    if (submitted.length === 0) {
      return null;
    }
    if (!TRAINER_PERSONAL_PROFILE_PATTERNS.IFSC_FORMAT.test(submitted)) {
      throw new TrainerAccountPersonalProfileInvalidIfscException();
    }
    return submitted;
  }

  private buildUpdateInput(
    dto: UpdateTrainerAccountPersonalProfileDto,
    currentName: string,
    currentPhone: string,
    currentBankName: string | null,
    currentIfsc: string | null,
    currentBankEncrypted: string | null,
    currentUpiEncrypted: string | null,
    currentJoined: TrainerProfileJoinedRow,
    scope: TrainerProfilePersistenceUpdate['scope'],
  ): TrainerProfilePersistenceUpdate {
    const phone = this.resolveNormalizedPhone(dto.phone, currentPhone);
    const ifscCode = this.resolveIfsc(dto.ifscCode, currentIfsc);
    const bankEnc = this.resolveEncryptedPayout(dto.accountNumber, currentBankEncrypted);
    const upiEnc = this.resolveEncryptedPayout(dto.upiId, currentUpiEncrypted);
    const specialization = dto.specialization
      ? dto.specialization.filter((item) => item.length > 0)
      : toStringList(currentJoined.specialization);
    const fieldsChanged = Object.keys(dto).filter(
      (key) => (dto as Record<string, unknown>)[key] !== undefined,
    );
    return {
      scope,
      fullName: dto.name ?? currentName,
      phone,
      specialization,
      bio: dto.bio !== undefined ? (dto.bio.length > 0 ? dto.bio : null) : currentJoined.bio,
      experienceYears:
        dto.experienceYears !== undefined ? dto.experienceYears : currentJoined.experience_years,
      bankName:
        dto.bankName !== undefined
          ? dto.bankName.length > 0
            ? dto.bankName
            : null
          : currentBankName,
      ifscCode,
      bankAccountEncrypted: bankEnc.ciphertext,
      upiIdEncrypted: upiEnc.ciphertext,
      accountHolderName:
        dto.accountHolderName !== undefined
          ? dto.accountHolderName.length > 0
            ? dto.accountHolderName
            : null
          : currentJoined.account_holder_name,
      fieldsChanged,
      bankAccountUpdated: bankEnc.changed,
      upiIdUpdated: upiEnc.changed,
    };
  }

  private safeDecrypt(ciphertext: string | null): string | null {
    if (!ciphertext) {
      return null;
    }
    try {
      return this.encryption.decrypt(ciphertext);
    } catch {
      this.logger.warn('Failed to decrypt refreshed trainer payout field.');
      return null;
    }
  }
}
