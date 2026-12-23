// RESPONSIBILITY: Orchestrates team overview reads and unique-validated atomic alert preference updates (Rule 8B).
// FLOW: Controllers -> Orchestrator -> Domain check -> ReadRepo / UnitOfWork / WriteRepo.

import { Injectable } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';

import { SuperadminTeamDomain } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-domain/superadmin-team.domain';
import { SuperadminTeamReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-repositories/superadmin-team-read.repository';
import { SuperadminTeamWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-repositories/superadmin-team-write.repository';

import type { SuperadminTeamAlertPreferencesUpdateDto } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-dto/superadmin-team-alerts-update.dto';
import type { SuperadminTeamResponsePayload } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-types/superadmin-team-management.types';

/** Orchestrator owning platform team listing and alert preference persistence. */
@Injectable()
export class SuperadminTeamOrchestratorService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: SuperadminTeamReadRepository,
    private readonly writeRepo: SuperadminTeamWriteRepository,
  ) {}

  /** Returns sanitized team users, RBAC roles, and alert preferences matching SuperadminTeamResponseSchema. */
  async getTeamOverview(): Promise<SuperadminTeamResponsePayload> {
    return this.readRepo.fetchTeamOverview();
  }

  /** Validates unique alert names and persists toggle changes atomically, returning null data. */
  async updateAlertPreferences(dto: SuperadminTeamAlertPreferencesUpdateDto): Promise<null> {
    SuperadminTeamDomain.assertUniqueAlertNames(dto.preferences.map((item) => item.name));
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();

    await this.unitOfWork.execute(dataSource, (session) =>
      this.writeRepo.updateAlertPreferences(
        session.manager,
        dto.preferences,
        actor.userId,
        actor.role,
        requestId,
      ),
    );
    return null;
  }
}
