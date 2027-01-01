// RESPONSIBILITY: Orchestrates team overview reads and durable idempotent atomic alert preference updates (Rules 8B, 103).
// FLOW: Controllers -> Orchestrator -> Domain check -> IdempotencyService -> ReadRepo / UnitOfWork / WriteRepo.

import { HttpStatus, Injectable } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { SuperadminTeamDomain } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-domain/superadmin-team.domain';
import { SuperadminTeamReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-repositories/superadmin-team-read.repository';
import { SuperadminTeamWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-repositories/superadmin-team-write.repository';

import type { SuperadminTeamAlertPreferencesUpdateDto } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-dto/superadmin-team-alerts-update.dto';
import type {
  IdempotentTeamResult,
  SuperadminTeamResponsePayload,
} from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-types/superadmin-team-management.types';

/** Orchestrator owning platform team listing and idempotent alert preference persistence. */
@Injectable()
export class SuperadminTeamOrchestratorService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: SuperadminTeamReadRepository,
    private readonly writeRepo: SuperadminTeamWriteRepository,
  ) {}

  /** Returns sanitized team users, RBAC roles, and alert preferences matching SuperadminTeamResponseSchema. */
  async getTeamOverview(): Promise<SuperadminTeamResponsePayload> {
    return this.readRepo.fetchTeamOverview();
  }

  /** Validates unique trimmed alert names and persists toggle changes atomically with durable PG idempotency. */
  async updateAlertPreferences(
    dto: SuperadminTeamAlertPreferencesUpdateDto,
    idempotencyKey?: string,
  ): Promise<IdempotentTeamResult<null>> {
    const normalized = dto.preferences.map((item) => ({
      name: item.name.trim(),
      enabled: item.enabled,
    }));
    SuperadminTeamDomain.assertUniqueAlertNames(normalized.map((item) => item.name));

    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();
    const fingerprint = [...normalized].sort((a, b) => a.name.localeCompare(b.name));

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: 'PATCH /api/v1/superadmin/team/alerts',
        idempotencyKey,
        payload: { preferences: fingerprint },
      },
      async () => {
        await this.unitOfWork.execute(dataSource, (session) =>
          this.writeRepo.updateAlertPreferences(
            session.manager,
            normalized,
            actor.userId,
            actor.role,
            requestId,
          ),
        );
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true as const,
            message: 'Alert preferences updated successfully.',
            data: null,
            requestId,
          },
        };
      },
    );
  }
}
