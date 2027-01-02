// RESPONSIBILITY: Atomic store order cancel/return orchestrator enforcing FOR UPDATE locks, stock restock, and balanced double-entry reversal (Rules 8B, 30, 103, 109, 119).
// FLOW: CommandController -> LifecycleService -> UnitOfWork(restock + ledger_entries + outbox + audit) -> StoreOrderLifecycleResult.

import { ConflictException, HttpStatus, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';

import type { StoreOrderReasonDto } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-dto/manager-store-order-management-lifecycle.dto';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

interface LockedOrderRow {
  id: string;
  order_number: string;
  member_id: string | null;
  total_minor: number | string;
  gst_amount_minor: number | string;
  currency: string;
  method: string | null;
  status: string;
  return_status: string;
}

interface OrderItemRow {
  product_id: string;
  quantity: number | string;
}

export interface StoreOrderLifecycleResult {
  readonly id: string;
  readonly orderNumber: string;
  readonly status: 'CANCELLED' | 'REFUNDED';
  readonly returnStatus: 'NONE' | 'FULL';
  readonly restockedItems: number;
  readonly restockedQty: number;
  readonly reversalJournalId: string | null;
  readonly totalMinor: number;
  readonly gstAmountMinor: number;
  readonly currency: string;
}

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

/** Coordinates atomic store order cancel/return, SKU restock, and double-entry ledger reversal. */
@Injectable()
export class ManagerStoreOrderManagementLifecycleService {
  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
  ) {}

  /** Cancels a PAID store order, restocks all line items, and posts a reversing ledger journal. */
  async cancelOrder(
    actor: AuthenticatedActor,
    orderId: string,
    dto: StoreOrderReasonDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<StoreOrderLifecycleResult>>> {
    return this.executeLifecycle(actor, orderId, 'CANCEL', dto.reason, idempotencyKey);
  }

  /** Marks a PAID store order as returned/refunded, restocks all line items, and posts a reversing ledger journal. */
  async returnOrder(
    actor: AuthenticatedActor,
    orderId: string,
    dto: StoreOrderReasonDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<StoreOrderLifecycleResult>>> {
    return this.executeLifecycle(actor, orderId, 'RETURN', dto.reason, idempotencyKey);
  }

  private async executeLifecycle(
    actor: AuthenticatedActor,
    orderId: string,
    mode: 'CANCEL' | 'RETURN',
    reason: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<StoreOrderLifecycleResult>>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const nextStatus = mode === 'CANCEL' ? 'CANCELLED' : 'REFUNDED';
    const nextReturnStatus = mode === 'CANCEL' ? 'NONE' : 'FULL';
    const eventName = mode === 'CANCEL' ? 'STORE.ORDER.CANCELLED' : 'STORE.ORDER.RETURNED';
    const endpoint = `POST /api/v1/manager/store/orders/${orderId}/${mode === 'CANCEL' ? 'cancel' : 'return'}`;

    return this.idempotency.executeOnce<ApiBody<StoreOrderLifecycleResult>>(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint, idempotencyKey, payload: { orderId, mode, reason } },
      async () => {
        const result = await this.unitOfWork.execute(ds, async (session) =>
          this.executeTx(session.manager, { actor, gymId, branchId, orderId, nextStatus, nextReturnStatus, eventName, reason, requestId }),
        );
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true,
            message: mode === 'CANCEL' ? 'Order cancelled and stock restocked.' : 'Order returned, refunded, and stock restocked.',
            data: result,
            requestId,
          },
        };
      },
    );
  }

  private async executeTx(
    manager: EntityManager,
    ctx: {
      actor: AuthenticatedActor;
      gymId: string;
      branchId: string;
      orderId: string;
      nextStatus: 'CANCELLED' | 'REFUNDED';
      nextReturnStatus: 'NONE' | 'FULL';
      eventName: string;
      reason: string;
      requestId: string;
    },
  ): Promise<StoreOrderLifecycleResult> {
    const order = extractReturningRows<LockedOrderRow>(
      await manager.query(
        `SELECT "id", "order_number", "member_id", "total_minor", "gst_amount_minor", "currency", "method", "status", "return_status"
         FROM "store_orders"
         WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "branch_id" = $3::uuid AND "deleted_at" IS NULL
         LIMIT 1 FOR UPDATE`,
        [ctx.orderId, ctx.gymId, ctx.branchId],
      ),
    )[0];
    if (!order) {
      throw new NotFoundException({
        message: 'Store order not found for this branch.',
        error: ERROR_CATEGORIES.NOT_FOUND,
        errorCode: 'STORE_ORDERS.ORDER.NOT_FOUND',
        statusCode: HttpStatus.NOT_FOUND,
      });
    }
    if (order.status !== 'PAID') {
      throw new ConflictException({
        message: `Store order in status ${order.status} cannot be changed to ${ctx.nextStatus}.`,
        error: ERROR_CATEGORIES.CONFLICT,
        errorCode: 'STORE_ORDERS.ORDER.INVALID_STATUS',
        statusCode: HttpStatus.CONFLICT,
      });
    }

    const items = extractReturningRows<OrderItemRow>(
      await manager.query(
        `SELECT "product_id", "quantity" FROM "store_order_items"
         WHERE "order_id" = $1::uuid AND "gym_id" = $2::uuid AND "branch_id" = $3::uuid AND "deleted_at" IS NULL
         ORDER BY "product_id" ASC`,
        [ctx.orderId, ctx.gymId, ctx.branchId],
      ),
    );
    let restockedQty = 0;
    for (const item of items) {
      const qty = Number(item.quantity);
      if (qty > 0) {
        await manager.query(
          `UPDATE "store_products"
           SET "stock_qty" = "stock_qty" + $4::int, "updated_by_id" = $5::uuid, "updated_at" = now()
           WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "branch_id" = $3::uuid`,
          [item.product_id, ctx.gymId, ctx.branchId, qty, ctx.actor.userId],
        );
        restockedQty += qty;
      }
    }

    await manager.query(
      `UPDATE "store_orders"
       SET "status" = $4::store_orders_status_enum,
           "return_status" = $5::store_orders_return_status_enum,
           "notes" = LEFT(COALESCE("notes" || ' | ', '') || $6, 500),
           "updated_at" = now()
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "branch_id" = $3::uuid`,
      [ctx.orderId, ctx.gymId, ctx.branchId, ctx.nextStatus, ctx.nextReturnStatus, `${ctx.nextStatus}: ${ctx.reason}`],
    );

    const totalMinor = Number(order.total_minor);
    const gstMinor = Math.min(Number(order.gst_amount_minor), totalMinor);
    const netMinor = totalMinor - gstMinor;
    let reversalJournalId: string | null = null;

    if (totalMinor > 0) {
      reversalJournalId = await this.postReversalLedger(manager, {
        gymId: ctx.gymId,
        branchId: ctx.branchId,
        orderId: order.id,
        memberId: order.member_id,
        method: order.method ?? 'CASH',
        totalMinor,
        netMinor,
        gstMinor,
        currency: order.currency,
        entryType: ctx.nextStatus === 'CANCELLED' ? 'STORE_ORDER_CANCEL' : 'STORE_ORDER_RETURN',
        narration: `${ctx.nextStatus} ${order.order_number}: ${ctx.reason}`.slice(0, 300),
      });
    }

    const payload = { orderId: order.id, orderNumber: order.order_number, status: ctx.nextStatus, returnStatus: ctx.nextReturnStatus, restockedItems: items.length, restockedQty, reversalJournalId, totalMinor, gstMinor };
    await manager.getRepository(EventsOutboxEntity).insert({
      eventId: generateUuidV4(),
      eventName: ctx.eventName,
      eventVersion: 1,
      gymId: ctx.gymId,
      branchId: ctx.branchId,
      aggregateId: order.id,
      correlationId: ctx.requestId,
      occurredAt: new Date(),
      payload: payload as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    });
    await manager.getRepository(AuditLogEntity).insert({
      gymId: ctx.gymId,
      branchId: ctx.branchId,
      actorId: ctx.actor.userId,
      actorRole: ctx.actor.role,
      action: ctx.eventName,
      entityType: 'store_orders',
      entityId: order.id,
      oldValue: { status: order.status, returnStatus: order.return_status } as QueryDeepPartialEntity<Record<string, unknown>>,
      newValue: payload as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: ctx.requestId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    });

    return {
      id: order.id,
      orderNumber: order.order_number,
      status: ctx.nextStatus,
      returnStatus: ctx.nextReturnStatus,
      restockedItems: items.length,
      restockedQty,
      reversalJournalId,
      totalMinor,
      gstAmountMinor: gstMinor,
      currency: order.currency,
    };
  }

  private async postReversalLedger(
    manager: EntityManager,
    input: {
      gymId: string; branchId: string; orderId: string; memberId: string | null; method: string;
      totalMinor: number; netMinor: number; gstMinor: number; currency: string; entryType: string; narration: string;
    },
  ): Promise<string> {
    const journalId = generateUuidV4();
    const isCash = input.method === 'CASH';
    const assetId = await this.ensureAccount(manager, input.gymId, isCash ? 'ASSET_CASH' : 'ASSET_BANK', isCash ? 'Cash in Hand' : 'Bank & Digital Collections', 'ASSET');
    const revId = await this.ensureAccount(manager, input.gymId, 'REV_STORE_SALES', 'Retail Store Sales Revenue', 'REVENUE');

    await manager.query(
      `INSERT INTO "ledger_entries"
         ("gym_id", "branch_id", "journal_id", "account_id", "direction", "amount_minor", "currency",
          "entry_type", "reference_type", "reference_id", "member_id", "payment_method", "narration")
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, 'CREDIT'::"ledger_entry_direction_enum", $5::bigint, $6,
               $7, 'STORE_ORDER', $8::uuid, $9::uuid, $10, $11)`,
      [input.gymId, input.branchId, journalId, assetId, String(input.totalMinor), input.currency, input.entryType, input.orderId, input.memberId, input.method, input.narration],
    );
    if (input.netMinor > 0) {
      await manager.query(
        `INSERT INTO "ledger_entries"
           ("gym_id", "branch_id", "journal_id", "account_id", "direction", "amount_minor", "currency",
            "entry_type", "reference_type", "reference_id", "member_id", "payment_method", "narration")
         VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, 'DEBIT'::"ledger_entry_direction_enum", $5::bigint, $6,
                 $7, 'STORE_ORDER', $8::uuid, $9::uuid, $10, $11)`,
        [input.gymId, input.branchId, journalId, revId, String(input.netMinor), input.currency, input.entryType, input.orderId, input.memberId, input.method, input.narration],
      );
    }
    if (input.gstMinor > 0) {
      const gstId = await this.ensureAccount(manager, input.gymId, 'TAX_GST_OUTPUT', 'GST Output Tax Liability', 'LIABILITY');
      await manager.query(
        `INSERT INTO "ledger_entries"
           ("gym_id", "branch_id", "journal_id", "account_id", "direction", "amount_minor", "currency",
            "entry_type", "reference_type", "reference_id", "member_id", "payment_method", "narration")
         VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, 'DEBIT'::"ledger_entry_direction_enum", $5::bigint, $6,
                 $7, 'STORE_ORDER', $8::uuid, $9::uuid, $10, $11)`,
        [input.gymId, input.branchId, journalId, gstId, String(input.gstMinor), input.currency, input.entryType, input.orderId, input.memberId, input.method, input.narration],
      );
    }
    return journalId;
  }

  private async ensureAccount(
    manager: EntityManager,
    gymId: string,
    code: string,
    name: string,
    accountType: 'ASSET' | 'REVENUE' | 'LIABILITY',
  ): Promise<string> {
    const pick = async (): Promise<string | undefined> =>
      extractReturningRows<{ id: string }>(
        await manager.query(`SELECT "id" FROM "ledger_accounts" WHERE "gym_id" = $1::uuid AND "code" = $2 AND "deleted_at" IS NULL LIMIT 1`, [gymId, code]),
      )[0]?.id;
    const found = await pick();
    if (found) return found;
    const created = extractReturningRows<{ id: string }>(
      await manager.query(
        `INSERT INTO "ledger_accounts" ("gym_id", "code", "name", "account_type", "is_system")
         VALUES ($1::uuid, $2, $3, $4::"ledger_account_type_enum", true)
         ON CONFLICT DO NOTHING RETURNING "id"`,
        [gymId, code, name, accountType],
      ),
    )[0]?.id;
    const resolved = created ?? (await pick());
    if (!resolved) {
      throw new InternalServerErrorException({
        message: 'Required ledger account could not be initialized.',
        error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
        errorCode: 'FINANCE_LEDGER.ACCOUNT.INIT_FAILED',
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      });
    }
    return resolved;
  }
}
