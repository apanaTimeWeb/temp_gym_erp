// RESPONSIBILITY: Serves sanitized trainer account security posture strictly scoped to JWT user and tenant (Rules 0G, 35, 56, 89).
// FLOW: QueryController -> QueryService -> ReadRepository(MASTER_DB) -> Mapper -> Wire DTO.

import { Injectable } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import { TrainerAccountSecurityNotFoundException } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-exceptions/trainer-account-security.exceptions';
import { TrainerAccountSecurityMapper } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-mappers/trainer-account-security.mapper';
import { TrainerAccountSecurityReadRepository } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-repositories/trainer-account-security-read.repository';

import type { TrainerSecurityPostureWireData } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-types/trainer-account-security.types';

/** Read-only query service for trainer account security posture. */
@Injectable()
export class TrainerAccountSecurityQueryService {
  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: TrainerAccountSecurityReadRepository,
  ) {}

  /** Fetches security posture for authenticated trainer inside verified JWT gym/branch scope. */
  async getSecurityPosture(userId: string): Promise<TrainerSecurityPostureWireData> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const row = await this.readRepo.findPostureByUserAndScope(userId, gymId, branchId);
    if (!row) {
      throw new TrainerAccountSecurityNotFoundException();
    }
    const domain = TrainerAccountSecurityMapper.toDomain(row);
    return TrainerAccountSecurityMapper.toPostureResponse(domain);
  }
}
