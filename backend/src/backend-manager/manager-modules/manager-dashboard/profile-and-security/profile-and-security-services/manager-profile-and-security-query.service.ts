// RESPONSIBILITY: Read-side service assembling authenticated manager profile from MASTER_DB + TENANT_DB branch name (Rules 0G, 39A, 39B).
// FLOW: QueryController -> QueryService -> ReadRepo (MASTER_DB + TENANT_DB) -> Mapper -> ManagerProfileWireData.

import { HttpException, Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import {
  ManagerProfileNotFoundException,
  ManagerProfileQueryFailedException,
} from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-exceptions/manager-profile-and-security.exceptions';
import {
  mapProfileDomainToWire,
  mapProfileRowToDomain,
} from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-mappers/manager-profile-and-security.mapper';
import { ManagerProfileAndSecurityReadRepository } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-repositories/manager-profile-and-security-read.repository';

import type { ManagerProfileWireData } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-types/manager-profile-and-security.types';

/** Read-only service resolving authenticated manager profile strictly within JWT scope. */
@Injectable()
export class ManagerProfileAndSecurityQueryService {
  private readonly logger = new Logger(ManagerProfileAndSecurityQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: ManagerProfileAndSecurityReadRepository,
  ) {}

  /** Fetches manager profile from MASTER_DB and branch display name from TENANT_DB (never swallows DB errors). */
  async getProfile(userId: string): Promise<ManagerProfileWireData> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const [profileRow, branchName] = await Promise.all([
        this.readRepo.findProfileByUserAndScope(userId, gymId, branchId),
        this.readRepo.findBranchNameById(gymId, branchId),
      ]);
      if (!profileRow) {
        throw new ManagerProfileNotFoundException();
      }
      return mapProfileDomainToWire(mapProfileRowToDomain(profileRow, branchName));
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      this.logger.error(
        `Manager profile read failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new ManagerProfileQueryFailedException();
    }
  }
}
