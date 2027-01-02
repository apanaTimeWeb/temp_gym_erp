// RESPONSIBILITY: Atomic POS checkout orchestrator enforcing Idempotency-Key, server-side pricing, FOR UPDATE stock locks, outbox & audit (Rules 8, 41, 103, 109).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(TX + outbox + audit) -> StorePosOrderWire.

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';

import { STORE_POS_MESSAGES } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-constants/manager-store-point-of-sale.constants';
import {
  composeOrderNotes,
  generatePosOrderNumber,
  isPgUniqueViolation,
  mergeAndSortCartItems,
  normalizePosPaymentMethod,
  priceLockedCart,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-domain/manager-store-point-of-sale.domain';
import {
  StorePosCheckoutFailedException,
  StorePosInsufficientStockException,
  StorePosInvalidMemberIdException,
  StorePosInvalidOrderException,
  StorePosInvalidPaymentMethodException,
  StorePosInvalidTotalException,
  StorePosMixedCurrencyException,
  StorePosOrderNumberConflictException,
  StorePosProductUnavailableException,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-exceptions/manager-store-point-of-sale.exceptions';
import { toStorePosOrderWire } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-mappers/manager-store-point-of-sale.mapper';
import { ManagerStorePointOfSaleWriteRepository } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-repositories/manager-store-point-of-sale-write.repository';
import { ManagerStorePointOfSaleLedgerCouponService } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-services/manager-store-point-of-sale-ledger-coupon.service';

import type { CreateStorePosOrderDto } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-dto/manager-store-point-of-sale-write.dto';
import type {
  StorePosLockedProductRow,
  StorePosOrderWire,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-types/manager-store-point-of-sale.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

/** Mutating POS checkout orchestrator guaranteeing idempotent replay, zero price tampering, and atomic stock decrement. */
@Injectable()
export class ManagerStorePointOfSaleOrchestratorService {
  private readonly logger = new Logger(ManagerStorePointOfSaleOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly writeRepo: ManagerStorePointOfSaleWriteRepository,
    @Optional() private readonly ledgerCoupon?: ManagerStorePointOfSaleLedgerCouponService,
  ) {}

  /** Places an atomic retail POS order using authoritative DB product prices and stock locks. */
  async placeOrder(
    actor: AuthenticatedActor,
    dto: CreateStorePosOrderDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<StorePosOrderWire>>> {
    if (!Array.isArray(dto.items) || dto.items.length === 0) throw new StorePosInvalidOrderException();
    const method = normalizePosPaymentMethod(dto.method);
    if (!method) throw new StorePosInvalidPaymentMethodException();

    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const merged = mergeAndSortCartItems(dto.items);
    const notes = composeOrderNotes(dto.notes, dto.customerName);

    return this.idempotency.executeOnce(
      {
        dataSource: ds,
        actorId: actor.userId,
        tenantScope: `${gymId}:${branchId}`,
        endpoint: 'POST /api/v1/manager/store/orders',
        idempotencyKey,
        payload: dto,
      },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            if (dto.customerId) {
              const memberOk = await this.writeRepo.memberExistsInBranch(session.manager, gymId, branchId, dto.customerId);
              if (!memberOk) throw new StorePosInvalidMemberIdException();
            }

            const sortedIds = merged.map((entry) => entry.productId);
            const lockedRows = await this.writeRepo.lockActiveProducts(session.manager, gymId, branchId, sortedIds);
            const productMap = new Map<string, StorePosLockedProductRow>();
            for (const row of lockedRows) productMap.set(row.id, row);

            if (productMap.size !== sortedIds.length) throw new StorePosProductUnavailableException();
            for (const entry of merged) {
              const prod = productMap.get(entry.productId);
              if (!prod) throw new StorePosProductUnavailableException();
              if (Number(prod.stock_qty) < entry.qty) throw new StorePosInsufficientStockException(prod.name);
            }

            const priced = priceLockedCart(merged, productMap);
            if (priced.error === 'MIXED_CURRENCY') throw new StorePosMixedCurrencyException();
            if (priced.error === 'INVALID_TOTAL') throw new StorePosInvalidTotalException();

            let discountMinor = 0;
            let appliedCouponCode: string | null = null;
            if (dto.couponCode && this.ledgerCoupon) {
              const redeemed = await this.ledgerCoupon.redeemCouponLocked(session.manager, {
                gymId,
                branchId,
                code: dto.couponCode,
                subtotalMinor: priced.totalMinor,
                memberId: dto.customerId ?? null,
              });
              discountMinor = redeemed.discountMinor;
              appliedCouponCode = redeemed.code;
            }
            const taxableMinor = Math.max(0, priced.totalMinor - discountMinor);
            const taxRateBps = dto.taxRateBps ?? 0;
            if (!Number.isInteger(taxRateBps) || taxRateBps < 0 || taxRateBps > 2800) {
              throw new StorePosInvalidTotalException();
            }
            const gstAmountBig = taxRateBps > 0 ? (BigInt(taxableMinor) * BigInt(taxRateBps) + 5000n) / 10000n : 0n;
            const finalTotalBig = BigInt(taxableMinor) + gstAmountBig;
            if (finalTotalBig > 2_147_483_647n) throw new StorePosInvalidTotalException();
            const gstAmountMinor = Number(gstAmountBig);
            const finalTotalMinor = Number(finalTotalBig);

            for (const line of priced.lines) {
              const decremented = await this.writeRepo.decrementStock(session.manager, gymId, branchId, line.productId, line.qty, actor.userId);
              if (!decremented) throw new StorePosInsufficientStockException(line.productName);
            }

            const tz = await this.writeRepo.findBusinessTimezone(session.manager, gymId);
            const orderNumber = generatePosOrderNumber(tz);
            const orderNotes = appliedCouponCode
              ? `${notes ? `${notes} | ` : ''}COUPON:${appliedCouponCode}(-${discountMinor})`.slice(0, 500)
              : notes;
            const order = await this.writeRepo.insertOrder(session.manager, {
              gymId,
              branchId,
              memberId: dto.customerId ?? null,
              orderNumber,
              totalMinor: finalTotalMinor,
              gstAmountMinor,
              currency: priced.currency,
              method,
              notes: orderNotes,
            });
            const insertedLines = await this.writeRepo.insertOrderItems(session.manager, gymId, branchId, order.id, priced.lines);
            if (this.ledgerCoupon) {
              await this.ledgerCoupon.postBalancedPosSaleLedger(session.manager, {
                gymId,
                branchId,
                orderId: order.id,
                memberId: dto.customerId ?? null,
                method,
                taxableMinor,
                gstMinor: gstAmountMinor,
                totalMinor: finalTotalMinor,
                currency: priced.currency,
                narration: `POS Sale ${orderNumber}${appliedCouponCode ? ` (Coupon ${appliedCouponCode})` : ''}`.slice(0, 300),
              });
            }
            await this.writeRepo.recordEventAndAudit(session.manager, {
              gymId,
              branchId,
              orderId: order.id,
              orderNumber,
              actorId: actor.userId,
              actorRole: actor.role,
              correlationId: requestId,
              totalMinor: order.totalMinor,
              currency: order.currency,
              method,
              itemCount: insertedLines.length,
            });
            return toStorePosOrderWire(order, insertedLines);
          });

          return {
            statusCode: HttpStatus.CREATED,
            body: { success: true, message: STORE_POS_MESSAGES.ORDER_CREATED, data, requestId },
          };
        } catch (error) {
          if (error instanceof HttpException) throw error;
          if (isPgUniqueViolation(error)) throw new StorePosOrderNumberConflictException();
          this.logger.error(`[store-point-of-sale:placeOrder] requestId=${requestId} gymId=${gymId}`, error instanceof Error ? error.stack : undefined);
          throw new StorePosCheckoutFailedException();
        }
      },
    );
  }
}
