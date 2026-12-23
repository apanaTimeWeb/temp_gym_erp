// RESPONSIBILITY: Coordinates idempotent read & read-all mutations inside single-DB UnitOfWork (Rules 8B, 30, 80, 103, 111).
// FLOW: CommandController -> IdempotencyService.executeOnce -> UnitOfWork -> WriteRepository -> ApiSuccess.

import { HttpStatus, Injectable } from '@nestjs/common';

import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { SUPERADMIN_NOTIFICATIONS_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-constants/superadmin-notifications.constants';
import { mapNotificationRowToWire } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-mappers/superadmin-notifications.mapper';
import { SuperadminNotificationsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-repositories/superadmin-notifications-write.repository';

import type {
  NotificationAuditMeta,
  NotificationWireItem,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-types/superadmin-notifications.types';
import type { IdempotencyResult } from '@/infrastructure/redis/idempotency.service';

type NotificationSuccessEnvelope<T> = {
  success: true;
  message: string;
  data: T;
  requestId: string;
};

/** Write-side CQRS orchestrator enforcing UUIDv4 idempotency and single-DB transactions. */
@Injectable()
export class SuperadminNotificationsOrchestratorService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly writeRepo: SuperadminNotificationsWriteRepository,
  ) {}

  /**
   * Marks one notification read idempotently strictly for actorId.
   * @param actorId - Authenticated Superadmin user UUID.
   * @param notificationId - Validated target notification UUID.
   * @param idempotencyKey - Client-supplied UUIDv4 Idempotency-Key.
   * @returns Idempotent envelope with updated NotificationWireItem.
   */
  async markRead(
    actorId: string,
    notificationId: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<NotificationSuccessEnvelope<NotificationWireItem>>> {
    const ds = await this.masterDb.getDataSource();
    const meta = this.buildAuditMeta(actorId);
    return this.idempotency.executeOnce<NotificationSuccessEnvelope<NotificationWireItem>>(
      {
        dataSource: ds,
        actorId,
        tenantScope: SUPERADMIN_NOTIFICATIONS_LIMITS.IDEMPOTENCY_SCOPE,
        endpoint: SUPERADMIN_NOTIFICATIONS_LIMITS.MARK_READ_ENDPOINT,
        idempotencyKey,
        payload: { notificationId },
      },
      async () => {
        const row = await this.unitOfWork.execute(ds, (s) =>
          this.writeRepo.markRead(s.manager, notificationId, meta),
        );
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true,
            message: 'Notification marked as read.',
            data: mapNotificationRowToWire(row),
            requestId: meta.correlationId,
          },
        };
      },
    );
  }

  /**
   * Marks all unread notifications read idempotently strictly for actorId.
   * @param actorId - Authenticated Superadmin user UUID.
   * @param idempotencyKey - Client-supplied UUIDv4 Idempotency-Key.
   * @returns Idempotent envelope with refreshed actor notification list.
   */
  async markAllRead(
    actorId: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<NotificationSuccessEnvelope<NotificationWireItem[]>>> {
    const ds = await this.masterDb.getDataSource();
    const meta = this.buildAuditMeta(actorId);
    return this.idempotency.executeOnce<NotificationSuccessEnvelope<NotificationWireItem[]>>(
      {
        dataSource: ds,
        actorId,
        tenantScope: SUPERADMIN_NOTIFICATIONS_LIMITS.IDEMPOTENCY_SCOPE,
        endpoint: SUPERADMIN_NOTIFICATIONS_LIMITS.MARK_ALL_READ_ENDPOINT,
        idempotencyKey,
        payload: { action: 'READ_ALL' },
      },
      async () => {
        const result = await this.unitOfWork.execute(ds, (s) =>
          this.writeRepo.markAllRead(s.manager, meta),
        );
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true,
            message: 'Notifications marked as read.',
            data: result.rows.map(mapNotificationRowToWire),
            requestId: meta.correlationId,
          },
        };
      },
    );
  }

  private buildAuditMeta(actorId: string): NotificationAuditMeta {
    const ctx = getCurrentRequestContext();
    return {
      actorId,
      correlationId: ctx?.requestId ?? generateUuidV4(),
      ipAddress: ctx?.client.ipAddress ?? null,
    };
  }
}
