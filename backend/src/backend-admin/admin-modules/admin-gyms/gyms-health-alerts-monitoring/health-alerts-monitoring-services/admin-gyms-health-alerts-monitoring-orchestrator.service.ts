// RESPONSIBILITY: Atomic orchestrator for POST /api/v1/admin/gym-health-alerts/:id/dismiss with Rule 103 idempotency, FOR UPDATE lock, outbox event, and onAfterCommit cache bump.
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(lock + resolve + outbox + audit) -> onAfterCommit cache bump.

import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  HEALTH_ALERTS_CACHE_CONFIG,
  HEALTH_ALERTS_EVENTS,
  HEALTH_ALERTS_MESSAGES,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-constants/admin-gyms-health-alerts-monitoring.constants';
import { assertAlertUuid } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-domain/admin-gyms-health-alerts-monitoring.domain';
import {
  HealthAlertsAlreadyDismissedException,
  HealthAlertsInvalidIdException,
  HealthAlertsMutationFailedException,
  HealthAlertsNotFoundException,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-exceptions/admin-gyms-health-alerts-monitoring.exceptions';
import { AdminGymsHealthAlertsMonitoringWriteRepository } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-repositories/admin-gyms-health-alerts-monitoring-write.repository';
import { GymHealthAlertStatus } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-repositories/gym-health-alert.entity';

import type { GymHealthAlertDismissResult } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-types/admin-gyms-health-alerts-monitoring.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Mutating orchestrator guaranteeing strict `gym_id` ownership, atomic dismiss transition, and post-commit cache invalidation. */
@Injectable()
export class AdminGymsHealthAlertsMonitoringOrchestratorService {
  private readonly logger = new Logger(AdminGymsHealthAlertsMonitoringOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly writeRepo: AdminGymsHealthAlertsMonitoringWriteRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  private async bumpCacheVersion(gymId: string): Promise<void> {
    const verKey = this.redisCache.buildKey(HEALTH_ALERTS_CACHE_CONFIG.NAMESPACE, gymId, 'ver');
    await this.redisCache.set(verKey, generateUuidV4(), HEALTH_ALERTS_CACHE_CONFIG.TTL_SECONDS * 24);
  }

  async dismissAlert(
    actor: AuthenticatedActor,
    alertIdRaw: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<GymHealthAlertDismissResult>> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const alertId = assertAlertUuid(alertIdRaw);
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce<GymHealthAlertDismissResult>(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: gymId,
        endpoint: `POST:/api/v1/admin/gym-health-alerts/${alertId}/dismiss`,
        idempotencyKey,
        payload: { alertId },
      },
      async () => {
        try {
          await this.unitOfWork.execute(dataSource, async (session) => {
            const locked = await this.writeRepo.lockByIdForGym(session.manager, gymId, alertId);
            if (!locked) throw new HealthAlertsNotFoundException();
            if (locked.status === GymHealthAlertStatus.RESOLVED) throw new HealthAlertsAlreadyDismissedException();

            const updated = await this.writeRepo.markResolved(session.manager, gymId, alertId, actor.userId);
            if (!updated) throw new HealthAlertsAlreadyDismissedException();

            await this.writeRepo.recordEventAndAudit(session.manager, {
              gymId,
              branchId: locked.branch_id,
              actorId: actor.userId,
              actorRole: actor.role,
              aggregateId: alertId,
              correlationId: requestId,
              eventName: HEALTH_ALERTS_EVENTS.DISMISSED,
              eventPayload: { alertId, branchId: locked.branch_id, severity: locked.severity, alertType: locked.alert_type },
              oldValue: { status: locked.status },
              newValue: { status: GymHealthAlertStatus.RESOLVED, dismissedByUserId: actor.userId },
            });
            session.onAfterCommit(() => this.bumpCacheVersion(gymId));
          });

          return {
            statusCode: HttpStatus.OK,
            body: { success: true, message: HEALTH_ALERTS_MESSAGES.DISMISSED_OK, data: null, requestId },
          };
        } catch (error) {
          if (
            error instanceof HealthAlertsInvalidIdException ||
            error instanceof HealthAlertsNotFoundException ||
            error instanceof HealthAlertsAlreadyDismissedException
          ) { throw error; }
          this.logger.error(`Health alert dismiss failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
          throw new HealthAlertsMutationFailedException();
        }
      },
    );
  }
}
