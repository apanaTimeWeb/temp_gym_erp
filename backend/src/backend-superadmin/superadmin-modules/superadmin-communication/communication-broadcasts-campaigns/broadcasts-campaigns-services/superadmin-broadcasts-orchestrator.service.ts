// RESPONSIBILITY: Coordinates durable idempotent broadcast mutations and delivery queueing inside single-DB UnitOfWork (Rules 8B, 30, 103, 113).
// FLOW: CommandController -> IdempotencyService.executeOnce -> UnitOfWork -> Write/Delivery Repository -> ApiSuccess.

import { HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';

import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { SUPERADMIN_BROADCASTS_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-constants/superadmin-broadcasts-campaigns.constants';
import { mapDeliveryResultToWire } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-mappers/superadmin-broadcasts-campaigns-delivery.mapper';
import { mapBroadcastRowToWire } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-mappers/superadmin-broadcasts-campaigns.mapper';
import { SuperadminBroadcastsDeliveryRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-repositories/superadmin-broadcasts-delivery.repository';
import { SuperadminBroadcastsLifecycleRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-repositories/superadmin-broadcasts-lifecycle.repository';
import { SuperadminBroadcastsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-repositories/superadmin-broadcasts-write.repository';
import { SuperadminBroadcastsBridgeService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-services/superadmin-broadcasts-bridge.service';

import type { SuperadminBroadcastCreateDto } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-dto/superadmin-broadcasts-create.dto';
import type { SuperadminBroadcastUpdateDto } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-dto/superadmin-broadcasts-update.dto';
import type {
  BroadcastAuditMeta,
  BroadcastDeliveryResultWireItem,
  BroadcastWireItem,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-types/superadmin-broadcasts-campaigns.types';
import type { IdempotencyResult } from '@/infrastructure/redis/idempotency.service';

type BroadcastSuccessEnvelope<T> = {
  success: true;
  message: string;
  data: T;
  requestId: string;
};

/** Write-side CQRS orchestrator enforcing UUIDv4 idempotency and single-DB transactions. */
@Injectable()
export class SuperadminBroadcastsOrchestratorService {
  private readonly logger = new Logger(SuperadminBroadcastsOrchestratorService.name);

  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly writeRepo: SuperadminBroadcastsWriteRepository,
    private readonly lifecycleRepo: SuperadminBroadcastsLifecycleRepository,
    private readonly deliveryRepo: SuperadminBroadcastsDeliveryRepository,
    @Optional() private readonly bridge?: SuperadminBroadcastsBridgeService,
  ) {}

  /** Creates a platform broadcast campaign idempotently (201 Created). */
  async createBroadcast(
    actorId: string,
    dto: SuperadminBroadcastCreateDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<BroadcastSuccessEnvelope<BroadcastWireItem>>> {
    const ds = await this.masterDb.getDataSource();
    const meta = this.buildAuditMeta(actorId);
    return this.idempotency.executeOnce<BroadcastSuccessEnvelope<BroadcastWireItem>>(
      {
        dataSource: ds,
        actorId,
        tenantScope: SUPERADMIN_BROADCASTS_LIMITS.IDEMPOTENCY_SCOPE,
        endpoint: SUPERADMIN_BROADCASTS_LIMITS.CREATE_ENDPOINT,
        idempotencyKey,
        payload: dto,
      },
      async () => {
        const row = await this.unitOfWork.execute(ds, (s) =>
          this.writeRepo.create(s.manager, dto, meta),
        );
        return {
          statusCode: HttpStatus.CREATED,
          body: {
            success: true,
            message: 'Broadcast created.',
            data: mapBroadcastRowToWire(row),
            requestId: meta.correlationId,
          },
        };
      },
    );
  }

  /** Partially updates a platform broadcast campaign idempotently. */
  async updateBroadcast(
    actorId: string,
    broadcastId: string,
    dto: SuperadminBroadcastUpdateDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<BroadcastSuccessEnvelope<BroadcastWireItem>>> {
    const ds = await this.masterDb.getDataSource();
    const meta = this.buildAuditMeta(actorId);
    return this.idempotency.executeOnce<BroadcastSuccessEnvelope<BroadcastWireItem>>(
      {
        dataSource: ds,
        actorId,
        tenantScope: SUPERADMIN_BROADCASTS_LIMITS.IDEMPOTENCY_SCOPE,
        endpoint: SUPERADMIN_BROADCASTS_LIMITS.UPDATE_ENDPOINT,
        idempotencyKey,
        payload: { broadcastId, ...dto },
      },
      async () => {
        const row = await this.unitOfWork.execute(ds, (s) =>
          this.writeRepo.update(s.manager, broadcastId, dto, meta),
        );
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true,
            message: 'Broadcast updated.',
            data: mapBroadcastRowToWire(row),
            requestId: meta.correlationId,
          },
        };
      },
    );
  }

  /** Soft-deletes a broadcast idempotently, returning data: {} to match FE empty-object schema. */
  async deleteBroadcast(
    actorId: string,
    broadcastId: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<BroadcastSuccessEnvelope<Record<string, never>>>> {
    const ds = await this.masterDb.getDataSource();
    const meta = this.buildAuditMeta(actorId);
    return this.idempotency.executeOnce<BroadcastSuccessEnvelope<Record<string, never>>>(
      {
        dataSource: ds,
        actorId,
        tenantScope: SUPERADMIN_BROADCASTS_LIMITS.IDEMPOTENCY_SCOPE,
        endpoint: SUPERADMIN_BROADCASTS_LIMITS.DELETE_ENDPOINT,
        idempotencyKey,
        payload: { broadcastId },
      },
      async () => {
        await this.unitOfWork.execute(ds, (s) =>
          this.lifecycleRepo.softDelete(s.manager, broadcastId, meta),
        );
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true,
            message: 'Broadcast deleted.',
            data: {},
            requestId: meta.correlationId,
          },
        };
      },
    );
  }

  /** Queues recipient delivery honestly as PENDING with a durable outbox event (no fake delivery). */
  async queueRecipientDelivery(
    actorId: string,
    broadcastId: string,
    recipientId: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<BroadcastSuccessEnvelope<BroadcastDeliveryResultWireItem>>> {
    const ds = await this.masterDb.getDataSource();
    const meta = this.buildAuditMeta(actorId);
    return this.idempotency.executeOnce<BroadcastSuccessEnvelope<BroadcastDeliveryResultWireItem>>(
      {
        dataSource: ds,
        actorId,
        tenantScope: SUPERADMIN_BROADCASTS_LIMITS.IDEMPOTENCY_SCOPE,
        endpoint: SUPERADMIN_BROADCASTS_LIMITS.DELIVER_ENDPOINT,
        idempotencyKey,
        payload: { broadcastId, recipientId },
      },
      async () => {
        const result = await this.unitOfWork.execute(ds, async (s) => {
          const out = await this.deliveryRepo.queueDelivery(s.manager, broadcastId, recipientId, meta);
          if (this.bridge) {
            const bridge = this.bridge;
            s.onAfterCommit(() => {
              void bridge
                .publishBroadcastToTenant({
                  broadcastId,
                  gymId: recipientId,
                  title: out.broadcast.title,
                  body: out.broadcast.body,
                  actorId,
                })
                .catch((err: unknown) => {
                  this.logger.warn(
                    `Broadcast bridge delivery failed broadcastId=${broadcastId} gymId=${recipientId} err=${err instanceof Error ? err.name : 'unknown'}`,
                  );
                });
            });
          }
          return out;
        });
        const mapped = mapDeliveryResultToWire(result.broadcast, result.delivery);
        const message = result.alreadyQueued
          ? 'Broadcast delivery already queued for this recipient.'
          : 'Broadcast delivery queued for processing.';
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true,
            message,
            data: mapped,
            requestId: meta.correlationId,
          },
        };
      },
    );
  }

  private buildAuditMeta(actorId: string): BroadcastAuditMeta {
    const ctx = getCurrentRequestContext();
    return {
      actorId,
      correlationId: ctx?.requestId ?? generateUuidV4(),
      ipAddress: ctx?.client.ipAddress ?? null,
    };
  }
}
