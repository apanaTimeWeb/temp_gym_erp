// RESPONSIBILITY: Atomic transactional SQL writes for POS checkout (locks products FOR UPDATE, decrements stock, inserts order/items/outbox/audit).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepository -> TENANT_DB (zero sibling entity imports, Rules 8A.1, 21, 30, 50, 109).

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { isValidIanaTimezone } from '@/core/utils/date-timezone.utils';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { MANAGER_STORE_POS_EVENTS } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-constants/manager-store-point-of-sale-events.constants';
import {
  STORE_POS_LIMITS,
  STORE_POS_ORDER_STATUS_PAID,
  STORE_POS_RETURN_STATUS_NONE,
  type StorePosPaymentMethod,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-constants/manager-store-point-of-sale.constants';

import type {
  StorePosEventAuditInput,
  StorePosInsertedLine,
  StorePosInsertedOrder,
  StorePosLockedProductRow,
  StorePosPricedLine,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-types/manager-store-point-of-sale.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Parameterized transactional repository for POS order placement (zero sibling imports). */
@Injectable()
export class ManagerStorePointOfSaleWriteRepository {
  /** Reads tenant IANA business_timezone from tenant_settings (fallback Asia/Kolkata). */
  async findBusinessTimezone(manager: EntityManager, gymId: string): Promise<string> {
    const raw: unknown = await manager.query(
      `SELECT ts."business_timezone" FROM "tenant_settings" ts WHERE ts."gym_id" = $1::uuid AND ts."deleted_at" IS NULL LIMIT 1`,
      [gymId],
    );
    const tz = extractReturningRows<{ business_timezone?: string }>(raw)[0]?.business_timezone;
    return tz && isValidIanaTimezone(tz) ? tz : STORE_POS_LIMITS.DEFAULT_TIMEZONE;
  }

  /** Confirms optional customerId references an active non-deleted member in caller branch. */
  async memberExistsInBranch(manager: EntityManager, gymId: string, branchId: string, memberId: string): Promise<boolean> {
    const raw: unknown = await manager.query(
      `SELECT "id" FROM "members" WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "branch_id" = $3::uuid AND "deleted_at" IS NULL LIMIT 1`,
      [memberId, gymId, branchId],
    );
    return extractReturningRows<{ id: string }>(raw).length > 0;
  }

  /** Acquires FOR UPDATE row locks on requested active SKUs ordered by UUID ASC to prevent deadlocks. */
  async lockActiveProducts(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    sortedProductIds: string[],
  ): Promise<StorePosLockedProductRow[]> {
    const raw: unknown = await manager.query(
      `SELECT "id", "name", "unit", "price_minor", "currency", "stock_qty", "is_active"
       FROM "store_products"
       WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid
         AND "id" = ANY($3::uuid[]) AND "deleted_at" IS NULL AND "is_active" = true
       ORDER BY "id" ASC
       FOR UPDATE`,
      [gymId, branchId, sortedProductIds],
    );
    return extractReturningRows<StorePosLockedProductRow>(raw);
  }

  /** Atomically decrements stock_qty with stock_qty >= qty guard; returns true strictly when 1 row updated. */
  async decrementStock(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    productId: string,
    qty: number,
    actorId: string,
  ): Promise<boolean> {
    const raw: unknown = await manager.query(
      `UPDATE "store_products"
       SET "stock_qty" = "stock_qty" - $4::int, "updated_by_id" = $5::uuid, "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "id" = $3::uuid
         AND "deleted_at" IS NULL AND "is_active" = true AND "stock_qty" >= $4::int
       RETURNING "id"`,
      [gymId, branchId, productId, qty, actorId],
    );
    return extractReturningRows<{ id: string }>(raw).length === 1;
  }

  /** Inserts an authoritative PAID store_orders header row and returns persisted snapshot. */
  async insertOrder(
    manager: EntityManager,
    input: {
      gymId: string; branchId: string; memberId: string | null; orderNumber: string;
      totalMinor: number; gstAmountMinor?: number; currency: string; method: StorePosPaymentMethod; notes: string | null;
    },
  ): Promise<StorePosInsertedOrder> {
    const raw: unknown = await manager.query(
      `INSERT INTO "store_orders" (
         "gym_id", "branch_id", "member_id", "order_number", "total_minor", "gst_amount_minor",
         "currency", "method", "notes", "status", "return_status"
       ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5::int, $6::int, $7, $8, $9, $10::store_orders_status_enum, $11::store_orders_return_status_enum)
       RETURNING "id", "order_number", "total_minor", "gst_amount_minor", "currency", "method", "notes", "member_id", "status", "return_status", "created_at"`,
      [
        input.gymId, input.branchId, input.memberId, input.orderNumber, input.totalMinor, input.gstAmountMinor ?? 0,
        input.currency, input.method, input.notes, STORE_POS_ORDER_STATUS_PAID, STORE_POS_RETURN_STATUS_NONE,
      ],
    );
    const row = extractReturningRows<{
      id: string; order_number: string; total_minor: number | string; gst_amount_minor: number | string;
      currency: string; method: StorePosPaymentMethod; notes: string | null; member_id: string | null;
      status: string; return_status: string; created_at: Date | string;
    }>(raw)[0];
    if (!row) throw new Error('store_orders INSERT returned no row');
    return {
      id: row.id, orderNumber: row.order_number, totalMinor: Number(row.total_minor), gstAmountMinor: Number(row.gst_amount_minor),
      currency: row.currency, method: row.method, notes: row.notes, memberId: row.member_id, status: row.status, returnStatus: row.return_status,
      createdAt: (() => {
        const dt = row.created_at instanceof Date ? row.created_at : new Date(row.created_at);
        return Number.isNaN(dt.getTime()) ? new Date(0) : dt;
      })(),
    };
  }

  /** Inserts priced order line items sequentially inside the active checkout TX. */
  async insertOrderItems(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    orderId: string,
    lines: StorePosPricedLine[],
  ): Promise<StorePosInsertedLine[]> {
    const inserted: StorePosInsertedLine[] = [];
    for (const line of lines) {
      const raw: unknown = await manager.query(
        `INSERT INTO "store_order_items" (
           "gym_id", "branch_id", "order_id", "product_id", "quantity", "unit_price_minor", "line_total_minor"
         ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::int, $6::int, $7::int)
         RETURNING "id"`,
        [gymId, branchId, orderId, line.productId, line.qty, line.unitPriceMinor, line.lineTotalMinor],
      );
      const id = extractReturningRows<{ id: string }>(raw)[0]?.id ?? '';
      inserted.push({ id, productId: line.productId, productName: line.productName, productUnit: line.productUnit, qty: line.qty, unitPriceMinor: line.unitPriceMinor });
    }
    return inserted;
  }

  /** Writes durable outbox event (zero PII) and redacted audit_logs entry inside the active TX. */
  async recordEventAndAudit(manager: EntityManager, input: StorePosEventAuditInput): Promise<void> {
    const payload = {
      orderId: input.orderId,
      orderNumber: input.orderNumber,
      totalMinor: input.totalMinor,
      currency: input.currency,
      method: input.method,
      itemCount: input.itemCount,
    };
    const outbox: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: MANAGER_STORE_POS_EVENTS.ORDER_CREATED,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: input.branchId,
      aggregateId: input.orderId,
      correlationId: input.correlationId,
      occurredAt: new Date(),
      payload: payload as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outbox);

    const audit: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: input.gymId,
      branchId: input.branchId,
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: MANAGER_STORE_POS_EVENTS.ORDER_CREATED,
      entityType: 'store_orders',
      entityId: input.orderId,
      oldValue: null,
      newValue: payload as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
