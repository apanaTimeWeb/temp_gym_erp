// RESPONSIBILITY: Atomic orchestrator for PATCH /:id/read and /read-all with Rule 103 idempotency, per-recipient locking, outbox events, and afterCommit cache bump.
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(notifications + outbox + audit) -> onAfterCommit cache bump.

import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  NOTIFICATIONS_CACHE_CONFIG,
  NOTIFICATIONS_EVENTS,
  NOTIFICATIONS_MESSAGES,
  NOTIFICATIONS_PATTERNS,
} from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-constants/admin-communication-notifications-center.constants';
import {
  NotificationsInvalidIdException,
  NotificationsMutationFailedException,
  NotificationsNotFoundException,
} from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-exceptions/admin-communication-notifications-center.exceptions';
import { mapNotificationRow } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-mappers/admin-communication-notifications-center.mapper';
import { AdminCommNotifsReadRepository } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-repositories/admin-communication-notifications-center-read.repository';
import { AdminCommNotifsWriteRepository } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-repositories/admin-communication-notifications-center-write.repository';

import type {
  NotificationReadAllResult,
  NotificationSingleResult,
} from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-types/admin-communication-notifications-center.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Mutating orchestrator guaranteeing strict `(gymId, actor.userId)` inbox isolation and outbox atomicity. */
@Injectable()
export class AdminCommNotifsOrchestratorService {
  private readonly logger = new Logger(AdminCommNotifsOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly readRepo: AdminCommNotifsReadRepository,
    private readonly writeRepo: AdminCommNotifsWriteRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  private async bumpUserCacheVersion(gymId: string, userId: string): Promise<void> {
    const key = this.redisCache.buildKey(NOTIFICATIONS_CACHE_CONFIG.NAMESPACE, gymId, `ver:${userId}`);
    await this.redisCache.set(key, generateUuidV4(), NOTIFICATIONS_CACHE_CONFIG.TTL_SECONDS * 24);
  }

  async markRead(actor: AuthenticatedActor, idRaw: string, key: string | undefined): Promise<IdempotencyResult<NotificationSingleResult>> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const id = idRaw.trim();
    if (!NOTIFICATIONS_PATTERNS.UUID.test(id)) throw new NotificationsInvalidIdException();
    const normalizedId = id.toLowerCase();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce<NotificationSingleResult>(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: `PATCH:/api/v1/admin/notifications/${normalizedId}/read`, idempotencyKey: key, payload: { id: normalizedId } },
      async () => {
        try {
          await this.unitOfWork.execute(dataSource, async (session) => {
            const locked = await this.writeRepo.lockByIdForRecipient(session.manager, gymId, actor.userId, normalizedId);
            if (!locked) throw new NotificationsNotFoundException();
            await this.writeRepo.markReadIfUnread(session.manager, gymId, actor.userId, normalizedId);
            if (!locked.readAt) {
              await this.writeRepo.recordEventAndAudit(session.manager, {
                gymId, branchId: locked.branchId, actorId: actor.userId, actorRole: actor.role,
                aggregateId: normalizedId, correlationId: requestId, eventName: NOTIFICATIONS_EVENTS.READ,
                eventPayload: { id: normalizedId, recipientUserId: actor.userId },
                oldValue: { read: false }, newValue: { read: true },
              });
            }
            session.onAfterCommit(() => this.bumpUserCacheVersion(gymId, actor.userId));
          });
          const updated = await this.readRepo.findByIdForRecipient(gymId, actor.userId, normalizedId);
          if (!updated) throw new NotificationsNotFoundException();
          return { statusCode: HttpStatus.OK, body: { success: true, message: NOTIFICATIONS_MESSAGES.MARKED_READ, data: mapNotificationRow(updated), requestId } };
        } catch (error) {
          if (error instanceof NotificationsInvalidIdException || error instanceof NotificationsNotFoundException) throw error;
          this.logger.error(`Notification markRead failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
          throw new NotificationsMutationFailedException();
        }
      },
    );
  }

  async markAllRead(actor: AuthenticatedActor, key: string | undefined): Promise<IdempotencyResult<NotificationReadAllResult>> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce<NotificationReadAllResult>(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: 'PATCH:/api/v1/admin/notifications/read-all', idempotencyKey: key, payload: { readAll: true } },
      async () => {
        try {
          await this.unitOfWork.execute(dataSource, async (session) => {
            const count = await this.writeRepo.markAllUnreadRead(session.manager, gymId, actor.userId);
            if (count > 0) {
              await this.writeRepo.recordEventAndAudit(session.manager, {
                gymId, branchId: null, actorId: actor.userId, actorRole: actor.role,
                aggregateId: actor.userId, correlationId: requestId, eventName: NOTIFICATIONS_EVENTS.READ_ALL,
                eventPayload: { recipientUserId: actor.userId, markedCount: count },
                oldValue: { unreadCount: count }, newValue: { unreadCount: 0 },
              });
            }
            session.onAfterCommit(() => this.bumpUserCacheVersion(gymId, actor.userId));
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: NOTIFICATIONS_MESSAGES.ALL_MARKED_READ, data: null, requestId } };
        } catch (error) {
          this.logger.error(`Notification markAllRead failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
          throw new NotificationsMutationFailedException();
        }
      },
    );
  }
}
