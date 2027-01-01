// RESPONSIBILITY: Orchestrates idempotent custom domain status updates inside UnitOfWork (Rules 8A.1, 75, 103).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork -> WriteRepo/ReadRepo.

import { HttpStatus, Injectable } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { SUPERADMIN_WHITE_LABEL_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-constants/superadmin-white-labeling-settings.constants';
import { PlatformDomainStatus } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-constants/superadmin-white-labeling-settings.enums';
import { resolveStatusTransition } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-domain/superadmin-white-labeling-settings.domain';
import { SuperadminWhiteLabelDomainNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-exceptions/superadmin-white-labeling-settings.exceptions';
import { SuperadminWhiteLabelMapper } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-mappers/superadmin-white-labeling-settings.mapper';
import { SuperadminWhiteLabelReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-repositories/superadmin-white-labeling-settings-read.repository';
import { SuperadminWhiteLabelWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-repositories/superadmin-white-labeling-settings-write.repository';

import type { SuperadminWhiteLabelUpdateStatusDto } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-dto/superadmin-white-labeling-settings.dto';
import type {
  IdempotentWhiteLabelResult,
  WhiteLabelDomainWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-types/superadmin-white-labeling-settings.types';

/** Command orchestrator enforcing durable PG idempotency and FOR UPDATE locking on domain transitions. */
@Injectable()
export class SuperadminWhiteLabelOrchestratorService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: SuperadminWhiteLabelReadRepository,
    private readonly writeRepo: SuperadminWhiteLabelWriteRepository,
  ) {}

  /** Transitions one custom domain status and emits SUPERADMIN.CUSTOM_DOMAIN.STATUS_UPDATED. */
  async updateDomainStatus(
    domainId: string,
    dto: SuperadminWhiteLabelUpdateStatusDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotentWhiteLabelResult<WhiteLabelDomainWire>> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: `PATCH /api/v1/superadmin/white-labeling/domains/${domainId}/status`,
        idempotencyKey,
        payload: { domainId, status: dto.status },
      },
      async () => {
        const updated = await this.unitOfWork.execute(dataSource, async (session) => {
          const locked = await this.writeRepo.lockActiveById(session.manager, domainId);
          if (!locked) throw new SuperadminWhiteLabelDomainNotFoundException(domainId);

          const transition = resolveStatusTransition(dto.status);
          const isUnchanged =
            (locked.status === transition.status && locked.ssl_status === transition.sslStatus) ||
            (locked.status === PlatformDomainStatus.DISABLED && dto.status === 'failed');
          if (isUnchanged) {
            const unchanged = await this.readRepo.findActiveById(domainId, session.manager);
            if (!unchanged) throw new SuperadminWhiteLabelDomainNotFoundException(domainId);
            return unchanged;
          }
          await this.writeRepo.updateStatus(session.manager, {
            domainId,
            status: transition.status,
            sslStatus: transition.sslStatus,
            verifiedAt: transition.verifiedAt,
          });
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: SUPERADMIN_WHITE_LABEL_EVENTS.STATUS_UPDATED,
            domainId,
            gymId: locked.gym_id,
            actorId: actor.userId,
            actorRole: actor.role,
            correlationId: requestId,
            payload: {
              domainId,
              domain: locked.domain,
              previousStatus: locked.status,
              nextStatus: transition.status,
              sslStatus: transition.sslStatus,
            },
          });

          const row = await this.readRepo.findActiveById(domainId, session.manager);
          if (!row) throw new SuperadminWhiteLabelDomainNotFoundException(domainId);
          return row;
        });

        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true as const,
            message: `Domain status successfully updated to ${dto.status}.`,
            data: SuperadminWhiteLabelMapper.toWire(updated),
            requestId,
          },
        };
      },
    );
  }
}
