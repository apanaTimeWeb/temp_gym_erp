// RESPONSIBILITY: Thin query service loading the authenticated trainer's personal profile with masked payout data (Rules 0G, 53, 56, 62, 89).
// FLOW: QueryController -> QueryService -> ReadRepository (TENANT_DB + MASTER_DB check) -> AesEncryptionService -> Mapper -> DTO.

import { Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';

import { TrainerAccountPersonalProfileNotFoundException } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-exceptions/trainer-account-personal-profile.exceptions';
import { TrainerAccountPersonalProfileMapper } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-mappers/trainer-account-personal-profile.mapper';
import { TrainerAccountPersonalProfileReadRepository } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-repositories/trainer-account-personal-profile-read.repository';

import type { TrainerAccountPersonalProfileResponseDto } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-dto/trainer-account-personal-profile-response.dto';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only service resolving authenticated trainer profile from TENANT_DB and MASTER_DB membership check. */
@Injectable()
export class TrainerAccountPersonalProfileQueryService {
  private readonly logger = new Logger(TrainerAccountPersonalProfileQueryService.name);

  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly tenantDb: TenantDataSourceManagerService,
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: TrainerAccountPersonalProfileReadRepository,
    private readonly encryption: AesEncryptionService,
  ) {}

  /**
   * Loads the authenticated trainer's profile strictly inside verified JWT gym/branch scope.
   * Decrypts bank/UPI solely inside memory to derive masked display tokens (never echoes raw secrets).
   *
   * @param actor - Verified JWT actor populated by JwtAuthGuard.
   * @returns Frontend-contract response DTO with masked payout fields.
   * @throws TrainerAccountPersonalProfileNotFoundException when membership or staff profile is absent.
   */
  async findProfileByActor(
    actor: AuthenticatedActor,
  ): Promise<TrainerAccountPersonalProfileResponseDto> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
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

    const row = await this.readRepo.findByUserIdOrThrow(tenantDs, actor.userId, gymId, branchId);
    const decrypted = {
      accountNumber: this.safeDecrypt(row.bank_account_encrypted, 'bank_account'),
      upiId: this.safeDecrypt(row.upi_id_encrypted, 'upi_id'),
    };
    const domain = TrainerAccountPersonalProfileMapper.toDomain(row, decrypted);
    return TrainerAccountPersonalProfileMapper.toResponseDto(domain);
  }

  private safeDecrypt(ciphertext: string | null, fieldLabel: string): string | null {
    if (!ciphertext) {
      return null;
    }
    try {
      return this.encryption.decrypt(ciphertext);
    } catch {
      this.logger.warn(`Failed to decrypt trainer payout field=${fieldLabel} (masked as absent).`);
      return null;
    }
  }
}
