// RESPONSIBILITY: Orchestrates idempotent notification read-state mutations atomically with outbox + redacted audit (Rules 8A.1, 8B, 30, 103).
// FLOW: CommandController -> Orchestrator -> IdempotencyService(TENANT_DB) -> UnitOfWork(TENANT_DB) -> WriteRepo -> ApiSuccess.

import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import {
  TRAINER_NOTIFICATIONS_ENDPOINTS,
  TRAINER_NOTIFICATIONS_EVENTS,
  TRAINER_NOTIFICATIONS_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-constants/trainer-account-notifications.constants';
import { TrainerAccountNotificationsNotFoundException } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-exceptions/trainer-account-notifications.exceptions';
import { TrainerAccountNotificationsMapper } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-mappers/trainer-account-notifications.mapper';
import { TrainerAccountNotificationsWriteRepository } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-repositories/trainer-account-notifications-write.repository';

import type {
  TrainerNotificationItemWireData,
  TrainerNotificationsCommandResult,
} from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-types/trainer-account-notifications.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Orchestrator owning single-DB TENANT_DB notification read-state updates with durable idempotency. */
@Injectable()
export class TrainerAccountNotificationsOrchestratorService {
  private readonly logger = new Logger(TrainerAccountNotificationsOrchestratorService.name);

  constructor(
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly tenantContext: TenantContextService,
    private readonly writeRepo: TrainerAccountNotificationsWriteRepository,
  ) {}

  /** Marks a single trainer-owned notification as read and emits outbox + audit on unread->read transition. */
  async markRead(
    actor: AuthenticatedActor,
    notificationId: string,
    idempotencyKey: string | undefined,
  ): Promise<TrainerNotificationsCommandResult<TrainerNotificationItemWireData>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: gymId,
        endpoint: TRAINER_NOTIFICATIONS_ENDPOINTS.MARK_READ(notificationId),
        idempotencyKey,
        payload: { notificationId },
      },
      async () => {
        const updatedRow = await this.unitOfWork.execute(dataSource, async (session) => {
          const existing = await this.writeRepo.lockByIdForRecipient(
            session.manager,
            gymId,
            branchId,
            actor.userId,
            notificationId,
          );
          if (!existing) {
            throw new TrainerAccountNotificationsNotFoundException();
          }

          const row = await this.writeRepo.markReadIfUnread(
            session.manager,
            gymId,
            branchId,
            actor.userId,
            notificationId,
          );
          if (!row) {
            throw new TrainerAccountNotificationsNotFoundException();
          }

          if (existing.read_at === null) {
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: TRAINER_NOTIFICATIONS_EVENTS.READ,
              gymId,
              branchId,
              actorId: actor.userId,
              aggregateId: notificationId,
              correlationId: requestId,
              eventPayload: { notificationId, recipientUserId: actor.userId },
              oldValue: { unread: true },
              newValue: { unread: false },
            });
          }
          return row;
        });

        const item = TrainerAccountNotificationsMapper.toWireItem(
          TrainerAccountNotificationsMapper.toDomain(updatedRow),
        );
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true as const,
            message: TRAINER_NOTIFICATIONS_MESSAGES.MARKED_READ,
            data: item,
            requestId,
          },
        };
      },
    );
  }

  /** Marks all unread trainer-owned notifications read atomically and returns data: null matching FE MSW. */
  async markAllRead(
    actor: AuthenticatedActor,
    idempotencyKey: string | undefined,
  ): Promise<TrainerNotificationsCommandResult<null>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: gymId,
        endpoint: TRAINER_NOTIFICATIONS_ENDPOINTS.MARK_ALL_READ,
        idempotencyKey,
        payload: { markAllRead: true },
      },
      async () => {
        const updatedCount = await this.unitOfWork.execute(dataSource, async (session) => {
          const count = await this.writeRepo.markAllUnreadRead(
            session.manager,
            gymId,
            branchId,
            actor.userId,
          );
          if (count > 0) {
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: TRAINER_NOTIFICATIONS_EVENTS.READ_ALL,
              gymId,
              branchId,
              actorId: actor.userId,
              aggregateId: actor.userId,
              correlationId: requestId,
              eventPayload: { recipientUserId: actor.userId, updatedCount: count },
              oldValue: { unreadCount: count },
              newValue: { unreadCount: 0 },
            });
          }
          return count;
        });

        this.logger.log({
          context: TrainerAccountNotificationsOrchestratorService.name,
          requestId,
          tenantId: gymId,
          action: 'MARK_ALL_READ',
          updatedCount,
        });

        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true as const,
            message: TRAINER_NOTIFICATIONS_MESSAGES.MARKED_ALL_READ,
            data: null,
            requestId,
          },
        };
      },
    );
  }
}
