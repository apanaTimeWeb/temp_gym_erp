// RESPONSIBILITY: Atomic orchestrator for mark-read, mark-all-read, and Rule 111 soft-delete mutations (Rules 8, 41, 103, 106, 111).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(TX + outbox + audit) -> onAfterCommit cache bump.

import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { MANAGER_NOTIFS_INBOX_EVENTS } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-constants/manager-notifications-inbox-events.constants';
import {
  NOTIFS_INBOX_CACHE_CONFIG,
  NOTIFS_INBOX_MESSAGES,
  NOTIFS_INBOX_PATTERNS,
} from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-constants/manager-notifications-inbox.constants';
import {
  NotifsInboxInvalidIdException,
  NotifsInboxMutationFailedException,
  NotifsInboxNotFoundException,
} from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-exceptions/manager-notifications-inbox.exceptions';
import { ManagerNotifsInboxWriteRepository } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-repositories/manager-notifications-inbox-write.repository';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

type NullApiBody = { success: true; message: string; data: null; requestId: string };

/** Mutating workflow orchestrator enforcing recipient isolation, idempotency, outbox events, and soft-delete. */
@Injectable()
export class ManagerNotifsInboxOrchestratorService {
  private readonly logger = new Logger(ManagerNotifsInboxOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly redisCache: RedisCacheService,
    private readonly writeRepo: ManagerNotifsInboxWriteRepository,
  ) {}

  private assertUuid(id: string): void {
    if (!NOTIFS_INBOX_PATTERNS.UUID.test(id)) throw new NotifsInboxInvalidIdException();
  }

  private async invalidateUserCache(gymId: string, branchId: string, userId: string): Promise<void> {
    const scope = `${gymId}:${branchId}:${userId}`;
    const verKey = this.redisCache.buildKey(
      NOTIFS_INBOX_CACHE_CONFIG.NAMESPACE,
      scope,
      NOTIFS_INBOX_CACHE_CONFIG.LIST_VERSION_KEY,
    );
    await this.redisCache.set(verKey, generateUuidV4(), NOTIFS_INBOX_CACHE_CONFIG.TTL_SECONDS * 24);
  }

  private rethrowKnownOrFail(error: unknown, op: string, gymId: string, requestId: string): never {
    if (error instanceof NotifsInboxInvalidIdException || error instanceof NotifsInboxNotFoundException) {
      throw error;
    }
    this.logger.error(
      `Notification ${op} failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
    );
    throw new NotifsInboxMutationFailedException();
  }

  /** Marks a single recipient-owned notification as read without overwriting an existing read_at. */
  async markRead(
    actor: AuthenticatedActor,
    id: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<NullApiBody>> {
    this.assertUuid(id);
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: `PATCH /api/v1/manager/notifications/${id}/read`, idempotencyKey, payload: { id } },
      async () => {
        try {
          await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockByIdForRecipient(session.manager, gymId, branchId, actor.userId, id);
            if (!locked) throw new NotifsInboxNotFoundException();
            await this.writeRepo.markReadIfUnread(session.manager, gymId, branchId, actor.userId, id);
            if (!locked.readAt) {
              await this.writeRepo.recordEventAndAudit(session.manager, {
                eventName: MANAGER_NOTIFS_INBOX_EVENTS.READ, gymId, branchId: locked.branchId,
                aggregateId: id, actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
                oldValue: { read: false }, newValue: { read: true },
                eventPayload: { notificationId: id, recipientUserId: actor.userId },
              });
            }
            session.onAfterCommit(() => this.invalidateUserCache(gymId, branchId, actor.userId));
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: NOTIFS_INBOX_MESSAGES.MARKED_READ, data: null, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'markRead', gymId, requestId);
        }
      },
    );
  }

  /** Marks all unread notifications belonging to the caller as read. */
  async markAllRead(
    actor: AuthenticatedActor,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<NullApiBody>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: 'PATCH /api/v1/manager/notifications/read-all', idempotencyKey, payload: { action: 'read-all' } },
      async () => {
        try {
          await this.unitOfWork.execute(ds, async (session) => {
            const count = await this.writeRepo.markAllUnreadRead(session.manager, gymId, branchId, actor.userId);
            if (count > 0) {
              await this.writeRepo.recordEventAndAudit(session.manager, {
                eventName: MANAGER_NOTIFS_INBOX_EVENTS.READ_ALL, gymId, branchId,
                aggregateId: actor.userId, actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
                oldValue: null, newValue: { updatedCount: count },
                eventPayload: { recipientUserId: actor.userId, updatedCount: count },
              });
              session.onAfterCommit(() => this.invalidateUserCache(gymId, branchId, actor.userId));
            }
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: NOTIFS_INBOX_MESSAGES.ALL_MARKED_READ, data: null, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'markAllRead', gymId, requestId);
        }
      },
    );
  }

  /** Soft-deletes a single recipient-owned notification (Rule 111). */
  async deleteNotification(
    actor: AuthenticatedActor,
    id: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<NullApiBody>> {
    this.assertUuid(id);
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: `DELETE /api/v1/manager/notifications/${id}`, idempotencyKey, payload: { id } },
      async () => {
        try {
          await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockByIdForRecipient(session.manager, gymId, branchId, actor.userId, id);
            if (!locked) throw new NotifsInboxNotFoundException();
            const affected = await this.writeRepo.softDeleteById(session.manager, gymId, branchId, actor.userId, id);
            if (affected === 0) throw new NotifsInboxNotFoundException();
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_NOTIFS_INBOX_EVENTS.DELETED, gymId, branchId: locked.branchId,
              aggregateId: id, actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { deleted: false }, newValue: { deleted: true },
              eventPayload: { notificationId: id, recipientUserId: actor.userId },
            });
            session.onAfterCommit(() => this.invalidateUserCache(gymId, branchId, actor.userId));
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: NOTIFS_INBOX_MESSAGES.DELETED, data: null, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'delete', gymId, requestId);
        }
      },
    );
  }
}
