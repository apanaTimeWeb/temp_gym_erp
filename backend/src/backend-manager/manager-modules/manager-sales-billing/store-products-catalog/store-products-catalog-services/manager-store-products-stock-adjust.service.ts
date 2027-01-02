// RESPONSIBILITY: Atomic Manager store stock adjustment service (RESTOCK, DAMAGE, RETURN, ADJUSTMENT) with FOR UPDATE, >=0 guard, and audit trail.
// FLOW: CommandController -> StockAdjustService -> IdempotencyService -> UnitOfWork -> audit_logs + events_outbox.

import { ConflictException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

export class AdjustStoreStockDto {
  @ApiProperty({ enum: ['RESTOCK', 'DAMAGE', 'RETURN', 'ADJUSTMENT'] })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @IsIn(['RESTOCK', 'DAMAGE', 'RETURN', 'ADJUSTMENT'])
  type!: 'RESTOCK' | 'DAMAGE' | 'RETURN' | 'ADJUSTMENT';

  @ApiProperty({ example: 10, description: 'Positive quantity for RESTOCK/RETURN/DAMAGE, or signed delta for ADJUSTMENT.' })
  @IsInt()
  @Min(-100_000)
  @Max(100_000)
  quantity!: number;

  @ApiPropertyOptional({ maxLength: 300 })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(300)
  reason?: string;
}

export interface StockAdjustmentResult {
  readonly productId: string;
  readonly sku: string;
  readonly previousStockQty: number;
  readonly newStockQty: number;
  readonly delta: number;
  readonly type: string;
}

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

/** Performs audited atomic stock restock/damage/return/correction adjustments blocking negative stock. */
@Injectable()
export class ManagerStoreProductsStockAdjustService {
  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
  ) {}

  async adjustStock(
    actor: AuthenticatedActor,
    productId: string,
    dto: AdjustStoreStockDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<StockAdjustmentResult>>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const delta =
      dto.type === 'DAMAGE'
        ? -Math.abs(dto.quantity)
        : dto.type === 'RESTOCK' || dto.type === 'RETURN'
          ? Math.abs(dto.quantity)
          : dto.quantity;

    return this.idempotency.executeOnce<ApiBody<StockAdjustmentResult>>(
      {
        dataSource: ds,
        actorId: actor.userId,
        tenantScope: `${gymId}:${branchId}`,
        endpoint: `POST /api/v1/manager/store/products/${productId}/adjust-stock`,
        idempotencyKey,
        payload: { productId, ...dto },
      },
      async () => {
        const data = await this.unitOfWork.execute(ds, async (session) => {
          const locked = extractReturningRows<{ id: string; sku: string; stock_qty: number }>(
            await session.manager.query(
              `SELECT "id", "sku", "stock_qty" FROM "store_products"
               WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "branch_id" = $3::uuid AND "deleted_at" IS NULL
               LIMIT 1 FOR UPDATE`,
              [productId, gymId, branchId],
            ),
          )[0];
          if (!locked) {
            throw new NotFoundException({
              message: 'Product not found for this branch.',
              error: 'NOT_FOUND',
              errorCode: 'STORE_PRODUCTS.PRODUCT.NOT_FOUND',
              statusCode: HttpStatus.NOT_FOUND,
            });
          }
          const prev = Number(locked.stock_qty);
          const next = prev + delta;
          if (next < 0) {
            throw new ConflictException({
              message: `Insufficient stock (${prev}) for adjustment (${delta}).`,
              error: 'CONFLICT',
              errorCode: 'STORE_PRODUCTS.STOCK.NEGATIVE',
              statusCode: HttpStatus.CONFLICT,
            });
          }
          await session.manager.query(
            `UPDATE "store_products" SET "stock_qty" = $1::integer, "updated_by_id" = $2::uuid, "updated_at" = now()
             WHERE "id" = $3::uuid AND "gym_id" = $4::uuid AND "branch_id" = $5::uuid`,
            [next, actor.userId, productId, gymId, branchId],
          );
          const payload = { productId, sku: locked.sku, previousStockQty: prev, newStockQty: next, delta, type: dto.type, reason: dto.reason ?? null };
          await session.manager.getRepository(EventsOutboxEntity).insert({
            eventId: generateUuidV4(),
            eventName: 'STORE.PRODUCT.STOCK_ADJUSTED',
            eventVersion: 1,
            gymId,
            branchId,
            aggregateId: productId,
            correlationId: requestId,
            occurredAt: new Date(),
            payload: payload as QueryDeepPartialEntity<Record<string, unknown>>,
            status: OutboxEventStatus.PENDING,
            attempts: 0,
            publishedAt: null,
            lastError: null,
          });
          await session.manager.getRepository(AuditLogEntity).insert({
            gymId,
            branchId,
            actorId: actor.userId,
            actorRole: actor.role,
            action: 'STORE.PRODUCT.STOCK_ADJUSTED',
            entityType: 'store_products',
            entityId: productId,
            oldValue: { stockQty: prev } as QueryDeepPartialEntity<Record<string, unknown>>,
            newValue: payload as QueryDeepPartialEntity<Record<string, unknown>>,
            correlationId: requestId,
            ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
          });
          return { productId, sku: locked.sku, previousStockQty: prev, newStockQty: next, delta, type: dto.type };
        });

        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true,
            message: 'Product stock adjusted and audited.',
            data,
            requestId,
          },
        };
      },
    );
  }
}
