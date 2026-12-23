// RESPONSIBILITY: Coordinates idempotent message queueing inside single-DB UnitOfWork without faking SENT delivery (Rules 8B, 30, 80, 103, 113).
// FLOW: CommandController -> IdempotencyService.executeOnce -> UnitOfWork -> WriteRepository -> ApiSuccess.

import { HttpStatus, Injectable } from '@nestjs/common';

import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { SUPERADMIN_MESSAGES_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-constants/superadmin-messaging-center.constants';
import { mapMessageRowToWire } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-mappers/superadmin-messaging-center.mapper';
import { SuperadminMessagingWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-repositories/superadmin-messaging-center-write.repository';

import type { SuperadminMessageCreateDto } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-dto/superadmin-messages-create.dto';
import type {
  MessageAuditMeta,
  TenantMessageWireItem,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-types/superadmin-messaging-center.types';
import type { IdempotencyResult } from '@/infrastructure/redis/idempotency.service';

type MessageSuccessEnvelope<T> = {
  success: true;
  message: string;
  data: T;
  requestId: string;
};

/** Write-side CQRS orchestrator enforcing UUIDv4 idempotency and single-DB transactions. */
@Injectable()
export class SuperadminMessagingOrchestratorService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly writeRepo: SuperadminMessagingWriteRepository,
  ) {}

  /**
   * Queues a direct tenant message idempotently (201 Created, status QUEUED + outbox event).
   * @param actorId - Authenticated Superadmin user UUID.
   * @param dto - Validated message compose payload.
   * @param idempotencyKey - Client-supplied UUIDv4 Idempotency-Key.
   * @returns Idempotent envelope with queued TenantMessageWireItem.
   */
  async queueMessage(
    actorId: string,
    dto: SuperadminMessageCreateDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<MessageSuccessEnvelope<TenantMessageWireItem>>> {
    const ds = await this.masterDb.getDataSource();
    const meta = this.buildAuditMeta(actorId);
    return this.idempotency.executeOnce<MessageSuccessEnvelope<TenantMessageWireItem>>(
      {
        dataSource: ds,
        actorId,
        tenantScope: SUPERADMIN_MESSAGES_LIMITS.IDEMPOTENCY_SCOPE,
        endpoint: SUPERADMIN_MESSAGES_LIMITS.CREATE_ENDPOINT,
        idempotencyKey,
        payload: dto,
      },
      async () => {
        const row = await this.unitOfWork.execute(ds, (s) =>
          this.writeRepo.queueMessage(s.manager, dto, meta),
        );
        return {
          statusCode: HttpStatus.CREATED,
          body: {
            success: true,
            message: 'Message queued for delivery.',
            data: mapMessageRowToWire(row),
            requestId: meta.correlationId,
          },
        };
      },
    );
  }

  private buildAuditMeta(actorId: string): MessageAuditMeta {
    const ctx = getCurrentRequestContext();
    return {
      actorId,
      correlationId: ctx?.requestId ?? generateUuidV4(),
      ipAddress: ctx?.client.ipAddress ?? null,
    };
  }
}
