// RESPONSIBILITY: Command orchestrator queueing honest PENDING rollout runs with durable PG idempotency (Rules 8A.1, 75, 103, 113).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(runs + outbox + audit_logs).

import { HttpStatus, Injectable } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { MigrationWireStatus } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-constants/superadmin-migrations.enums';
import {
  SuperadminMigrationAlreadyQueuedException,
  SuperadminMigrationNoActiveTenantsException,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-exceptions/superadmin-migrations.exceptions';
import { SuperadminMigrationsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-repositories/superadmin-migrations-read.repository';
import { SuperadminMigrationsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-repositories/superadmin-migrations-write.repository';

import type { SuperadminTriggerMigrationDto } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-dto/superadmin-migrations.dto';
import type {
  IdempotentMigrationResult,
  MigrationTriggerWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-types/superadmin-migrations.types';

/** Orchestrates confirmed rollout triggers as honest PENDING rows (live DDL execution worker deferred to Wave 2D). */
@Injectable()
export class SuperadminMigrationsOrchestratorService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: SuperadminMigrationsReadRepository,
    private readonly writeRepo: SuperadminMigrationsWriteRepository,
  ) {}

  /** Queues PENDING tenant rollout runs atomically with SUPERADMIN.MIGRATION.TRIGGERED outbox event and audit log. */
  async triggerRollout(
    dto: SuperadminTriggerMigrationDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotentMigrationResult<MigrationTriggerWire>> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();
    const targetVersion = dto.targetVersion.trim();

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: 'POST /api/v1/superadmin/system-ops/migrations/trigger',
        idempotencyKey,
        payload: { targetVersion },
      },
      async () => {
        const targets = await this.readRepo.listActiveRolloutTargets();
        if (targets.length === 0) {
          throw new SuperadminMigrationNoActiveTenantsException();
        }

        const primaryRunId = await this.unitOfWork.execute(dataSource, async (session) => {
          const gymIds = targets.map((t) => t.gym_id);
          const inFlight = await this.writeRepo.findInFlightGymIdsForVersion(
            session.manager,
            gymIds,
            targetVersion,
          );
          const eligible = targets.filter((t) => !inFlight.has(t.gym_id));
          if (eligible.length === 0) {
            throw new SuperadminMigrationAlreadyQueuedException(targetVersion);
          }

          const createdIds = await this.writeRepo.insertPendingRuns(
            session.manager,
            eligible,
            targetVersion,
          );
          const entityId = createdIds[0]!;
          await this.writeRepo.recordTriggeredEventAndAudit(session.manager, {
            entityId,
            targetVersion,
            queuedGymCount: eligible.length,
            skippedInFlightCount: targets.length - eligible.length,
            actorId: actor.userId,
            actorRole: actor.role,
            correlationId: requestId,
          });
          return entityId;
        });

        return {
          statusCode: HttpStatus.ACCEPTED,
          body: {
            success: true as const,
            message: 'Schema migration rollout queued.',
            data: {
              id: primaryRunId,
              version: targetVersion,
              status: MigrationWireStatus.PENDING,
            },
            requestId,
          },
        };
      },
    );
  }
}
