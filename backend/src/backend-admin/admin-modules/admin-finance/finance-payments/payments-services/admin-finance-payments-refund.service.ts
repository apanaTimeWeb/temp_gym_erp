// RESPONSIBILITY: Executes atomic bidirectional member payment refunds/reversals with balanced ledger entries & coupon rollback (Rules 8B, 30, 103, 109, 119).
// FLOW: CommandController -> AdminFinancePaymentsRefundService -> UnitOfWork(FOR UPDATE + ledger_entries + payment_refunds + audit + outbox).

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
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { PAYMENTS_CACHE_CONFIG } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-constants/admin-finance-payments.constants';

import type { AdminRefundPaymentDto } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-dto/admin-finance-payments-refund.dto';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

interface LockedPaymentRow {
  id: string;
  branch_id: string | null;
  member_id: string | null;
  subscription_id?: string | null;
  amount_minor: number | string;
  gst_amount_minor?: number | string | null;
  currency: string;
  method: string;
  status: string;
  coupon_code: string | null;
}

export interface RefundPaymentResult {
  readonly refundId: string;
  readonly paymentId: string;
  readonly reversalJournalId: string;
  readonly refundedAmountMinor: number;
  readonly totalRefundedMinor: number;
  readonly paymentStatus: string;
  readonly currency: string;
  readonly couponReversed: boolean;
}

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

const REFUNDABLE_STATUSES = new Set(['PAID', 'COMPLETED', 'SETTLED', 'PARTIAL']);

/** Handles full and partial member payment refunds with double-entry ledger reversal and coupon rollback. */
@Injectable()
export class AdminFinancePaymentsRefundService {
  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly redisCache: RedisCacheService,
  ) {}

  private async bumpFinanceCachesAfterCommit(gymId: string): Promise<void> {
    const version = generateUuidV4();
    await Promise.all([
      this.redisCache.set(
        this.redisCache.buildKey(PAYMENTS_CACHE_CONFIG.NAMESPACE, gymId, 'ver'),
        version,
        PAYMENTS_CACHE_CONFIG.VERSION_TTL_SECONDS,
      ),
      this.redisCache.set(
        this.redisCache.buildKey(PAYMENTS_CACHE_CONFIG.SUMMARY_NAMESPACE, gymId, 'ver'),
        version,
        PAYMENTS_CACHE_CONFIG.VERSION_TTL_SECONDS,
      ),
    ]).catch(() => undefined);
  }

  /** Refunds or reverses a settled payment atomically (idempotent via durable PG key). */
  async refundPayment(
    actor: AuthenticatedActor,
    paymentId: string,
    dto: AdminRefundPaymentDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<RefundPaymentResult>>> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce<ApiBody<RefundPaymentResult>>(
      {
        dataSource: ds,
        actorId: actor.userId,
        tenantScope: gymId,
        endpoint: `POST /api/v1/admin/finance/payments/${paymentId}/refund`,
        idempotencyKey,
        payload: { paymentId, amountMinor: dto.amountMinor ?? null, reason: dto.reason },
      },
      async () => {
        const result = await this.unitOfWork.execute(ds, (session) =>
          this.executeRefundTx(session.manager, actor, gymId, paymentId, dto, requestId),
        );
        // Rule 106: Invalidate versioned list & summary caches strictly after PG commit.
        await this.bumpFinanceCachesAfterCommit(gymId);
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true,
            message: 'Payment refunded and reversing ledger journal posted.',
            data: result,
            requestId,
          },
        };
      },
    );
  }

  private async executeRefundTx(
    manager: EntityManager,
    actor: AuthenticatedActor,
    gymId: string,
    paymentId: string,
    dto: AdminRefundPaymentDto,
    requestId: string,
  ): Promise<RefundPaymentResult> {
    const locked = extractReturningRows<LockedPaymentRow>(
      await manager.query(
        `SELECT "id", "branch_id", "member_id", "subscription_id", "amount_minor", "gst_amount_minor", "currency", "method", "status", "coupon_code"
         FROM "payments"
         WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "deleted_at" IS NULL
         LIMIT 1 FOR UPDATE`,
        [paymentId, gymId],
      ),
    )[0];
    if (!locked) {
      throw new NotFoundException({
        message: 'Payment not found for this gym.',
        error: ERROR_CATEGORIES.NOT_FOUND,
        errorCode: 'FINANCE_PAYMENTS.PAYMENT.NOT_FOUND',
        statusCode: HttpStatus.NOT_FOUND,
      });
    }
    if (!REFUNDABLE_STATUSES.has(locked.status)) {
      throw new ConflictException({
        message: `Payment in status ${locked.status} cannot be refunded.`,
        error: ERROR_CATEGORIES.CONFLICT,
        errorCode: 'FINANCE_PAYMENTS.REFUND.INVALID_STATUS',
        statusCode: HttpStatus.CONFLICT,
      });
    }

    const existingSumRow = extractReturningRows<{ total: string | number }>(
      await manager.query(
        `SELECT COALESCE(SUM("amount_minor"), 0)::bigint AS "total"
         FROM "payment_refunds"
         WHERE "payment_id" = $1::uuid AND "gym_id" = $2::uuid AND "deleted_at" IS NULL
           AND "status" IN ('PENDING', 'PROCESSED', 'DISBURSED')`,
        [paymentId, gymId],
      ),
    )[0];
    const alreadyRefunded = Number(existingSumRow?.total ?? 0);
    const originalMinor = Number(locked.amount_minor);
    const remaining = originalMinor - alreadyRefunded;
    const refundMinor = dto.amountMinor ?? remaining;

    if (refundMinor <= 0 || refundMinor > remaining) {
      throw new ConflictException({
        message: `Refund amount exceeds remaining refundable balance (${remaining}).`,
        error: ERROR_CATEGORIES.CONFLICT,
        errorCode: 'FINANCE_PAYMENTS.REFUND.EXCEEDS_BALANCE',
        statusCode: HttpStatus.CONFLICT,
      });
    }

    const journalId = generateUuidV4();
    const isCash = locked.method === 'CASH';
    const assetAcctId = await this.ensureSystemAccount(
      manager,
      gymId,
      isCash ? 'ASSET_CASH' : 'ASSET_BANK',
      isCash ? 'Cash in Hand' : 'Bank & Digital Collections',
      'ASSET',
    );
    const revAcctId = await this.ensureSystemAccount(
      manager,
      gymId,
      'REV_MEMBERSHIP',
      'Membership Subscription Revenue',
      'REVENUE',
    );

    const originalGstMinor = Math.max(0, Math.min(Number(locked.gst_amount_minor ?? 0), originalMinor));
    const refundGstMinor = originalMinor > 0 && originalGstMinor > 0
      ? Math.round((originalGstMinor * refundMinor) / originalMinor)
      : 0;
    const refundNetMinor = Math.max(0, refundMinor - refundGstMinor);
    const narration = `Refund: ${dto.reason}`.slice(0, 300);
    await manager.query(
      `INSERT INTO "ledger_entries"
         ("gym_id", "branch_id", "journal_id", "account_id", "direction", "amount_minor", "currency",
          "entry_type", "reference_type", "reference_id", "member_id", "payment_method", "narration")
       VALUES
         ($1::uuid, $2::uuid, $3::uuid, $4::uuid, 'CREDIT'::"ledger_entry_direction_enum", $5::bigint, $6,
          'PAYMENT_REFUND', 'PAYMENT_REFUND', $7::uuid, $8::uuid, $9, $10)`,
      [gymId, locked.branch_id, journalId, assetAcctId, String(refundMinor), locked.currency, paymentId, locked.member_id, locked.method, narration],
    );
    if (refundNetMinor > 0) {
      await manager.query(
        `INSERT INTO "ledger_entries"
           ("gym_id", "branch_id", "journal_id", "account_id", "direction", "amount_minor", "currency",
            "entry_type", "reference_type", "reference_id", "member_id", "payment_method", "narration")
         VALUES
           ($1::uuid, $2::uuid, $3::uuid, $4::uuid, 'DEBIT'::"ledger_entry_direction_enum", $5::bigint, $6,
            'PAYMENT_REFUND', 'PAYMENT_REFUND', $7::uuid, $8::uuid, $9, $10)`,
        [gymId, locked.branch_id, journalId, revAcctId, String(refundNetMinor), locked.currency, paymentId, locked.member_id, locked.method, narration],
      );
    }
    if (refundGstMinor > 0) {
      const gstAcctId = await this.ensureSystemAccount(
        manager,
        gymId,
        'TAX_GST_OUTPUT',
        'GST Output Tax Liability',
        'LIABILITY',
      );
      await manager.query(
        `INSERT INTO "ledger_entries"
           ("gym_id", "branch_id", "journal_id", "account_id", "direction", "amount_minor", "currency",
            "entry_type", "reference_type", "reference_id", "member_id", "payment_method", "narration")
         VALUES
           ($1::uuid, $2::uuid, $3::uuid, $4::uuid, 'DEBIT'::"ledger_entry_direction_enum", $5::bigint, $6,
            'PAYMENT_REFUND', 'PAYMENT_REFUND', $7::uuid, $8::uuid, $9, $10)`,
        [gymId, locked.branch_id, journalId, gstAcctId, String(refundGstMinor), locked.currency, paymentId, locked.member_id, locked.method, narration],
      );
    }

    const refundId = generateUuidV4();
    await manager.query(
      `INSERT INTO "payment_refunds"
         ("id", "gym_id", "branch_id", "payment_id", "amount_minor", "currency", "status", "reason", "reversal_journal_id", "processed_at")
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::integer, $6, 'PROCESSED'::payment_refunds_status_enum, $7, $8::uuid, now())`,
      [refundId, gymId, locked.branch_id, paymentId, refundMinor, locked.currency, dto.reason, journalId],
    );

    const totalRefunded = alreadyRefunded + refundMinor;
    const isFullRefund = totalRefunded >= originalMinor;
    const nextStatus = isFullRefund ? 'REFUNDED' : locked.status;
    if (isFullRefund) {
      await manager.query(
        `UPDATE "payments" SET "status" = 'REFUNDED'::payments_status_enum, "updated_at" = now() WHERE "id" = $1::uuid AND "gym_id" = $2::uuid`,
        [paymentId, gymId],
      );
      if (locked.subscription_id) {
        await manager.query(
          `UPDATE "member_subscriptions"
           SET "status" = 'CANCELLED'::"member_subs_status_enum", "freeze_from" = NULL, "freeze_until" = NULL, "updated_at" = now()
           WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "status"::text IN ('ACTIVE', 'FROZEN', 'PENDING') AND "deleted_at" IS NULL`,
          [locked.subscription_id, gymId],
        );
        if (locked.member_id) {
          const otherActive = extractReturningRows<{ id: string }>(
            await manager.query(
              `SELECT "id" FROM "member_subscriptions"
               WHERE "gym_id" = $1::uuid AND "member_id" = $2::uuid AND "id" <> $3::uuid
                 AND "status"::text = 'ACTIVE' AND "deleted_at" IS NULL LIMIT 1`,
              [gymId, locked.member_id, locked.subscription_id],
            ),
          );
          if (otherActive.length === 0) {
            await manager.query(
              `UPDATE "members" SET "status" = 'INACTIVE'::"members_status_enum", "updated_at" = now()
               WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "status"::text <> 'BLACKLISTED' AND "deleted_at" IS NULL`,
              [locked.member_id, gymId],
            );
          }
        }
      }
    }

    let couponReversed = false;
    if (isFullRefund && locked.coupon_code) {
      const reversedRows = extractReturningRows<{ coupon_id: string }>(
        await manager.query(
          `UPDATE "coupon_redemptions" SET "reversed_at" = now()
           WHERE "gym_id" = $1::uuid AND "payment_id" = $2::uuid AND "reversed_at" IS NULL
           RETURNING "coupon_id"`,
          [gymId, paymentId],
        ),
      );
      if (reversedRows.length > 0) {
        await manager.query(
          `UPDATE "coupons" SET "used_count" = GREATEST("used_count" - 1, 0), "updated_at" = now()
           WHERE "id" = $1::uuid AND "gym_id" = $2::uuid`,
          [reversedRows[0]!.coupon_id, gymId],
        );
        couponReversed = true;
      }
    }

    const payload = { refundId, paymentId, reversalJournalId: journalId, refundMinor, totalRefunded, paymentStatus: nextStatus, couponReversed };
    await manager.getRepository(EventsOutboxEntity).insert({
      eventId: generateUuidV4(),
      eventName: 'FINANCE.PAYMENT.REFUNDED',
      eventVersion: 1,
      gymId,
      branchId: locked.branch_id,
      aggregateId: paymentId,
      correlationId: requestId,
      occurredAt: new Date(),
      payload: payload as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    });
    await manager.getRepository(AuditLogEntity).insert({
      gymId,
      branchId: locked.branch_id,
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'FINANCE.PAYMENT.REFUNDED',
      entityType: 'payments',
      entityId: paymentId,
      oldValue: { status: locked.status, alreadyRefunded } as QueryDeepPartialEntity<Record<string, unknown>>,
      newValue: payload as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: requestId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    });

    return {
      refundId,
      paymentId,
      reversalJournalId: journalId,
      refundedAmountMinor: refundMinor,
      totalRefundedMinor: totalRefunded,
      paymentStatus: nextStatus,
      currency: locked.currency,
      couponReversed,
    };
  }

  private async ensureSystemAccount(
    manager: EntityManager,
    gymId: string,
    code: string,
    name: string,
    accountType: 'ASSET' | 'REVENUE' | 'LIABILITY',
  ): Promise<string> {
    const pick = async (): Promise<string | undefined> =>
      extractReturningRows<{ id: string }>(
        await manager.query(
          `SELECT "id" FROM "ledger_accounts" WHERE "gym_id" = $1::uuid AND "code" = $2 AND "deleted_at" IS NULL LIMIT 1`,
          [gymId, code],
        ),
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
