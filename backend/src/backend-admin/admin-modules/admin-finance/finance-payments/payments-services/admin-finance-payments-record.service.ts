// RESPONSIBILITY: Atomic Admin payment recording with balanced double-entry ledger, tenant receipt_prefix enforcement, audit/outbox, and post-commit cache invalidation (Rules 8B, 103, 106, 109, 119).
// FLOW: CommandController -> RecordService -> IdempotencyService -> UnitOfWork -> post-commit Redis version bump.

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

import type { AdminRecordPaymentDto } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-dto/admin-finance-payments-create.dto';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

export interface RecordPaymentResult {
  readonly paymentId: string;
  readonly invoiceNumber: string;
  readonly receiptNumber: string;
  readonly journalId: string;
  readonly amountMinor: number;
  readonly gstAmountMinor: number;
  readonly currency: string;
  readonly status: string;
}

export interface PaymentRecordOptions {
  readonly branches: Array<{ id: string; name: string }>;
  readonly members: Array<{ id: string; name: string; branchId: string }>;
}

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

/** Records settled member payments from Admin Console with double-entry ledger & tenant receipt prefix. */
@Injectable()
export class AdminFinancePaymentsRecordService {
  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly redisCache: RedisCacheService,
  ) {}

  private async bumpCachesAfterCommit(gymId: string): Promise<void> {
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

  /** Returns active branch & member options strictly scoped to caller JWT gymId (1:1 ownership). */
  async fetchRecordOptions(): Promise<ApiBody<PaymentRecordOptions>> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const [branches, members] = await Promise.all([
      ds.query(
        `SELECT "id", "name" FROM "branches" WHERE "gym_id" = $1::uuid AND "is_active" = true AND "deleted_at" IS NULL ORDER BY "name" ASC`,
        [gymId],
      ),
      ds.query(
        `SELECT "id", "full_name" AS "name", "branch_id" AS "branchId" FROM "members" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL ORDER BY "full_name" ASC LIMIT 200`,
        [gymId],
      ),
    ]);
    return {
      success: true,
      message: 'Payment options loaded.',
      data: {
        branches: extractReturningRows<{ id: string; name: string }>(branches),
        members: extractReturningRows<{ id: string; name: string; branchId: string }>(members),
      },
      requestId,
    };
  }

  /** Records a settled member payment atomically with balanced double-entry ledger & tenant receipt prefix. */
  async recordPayment(
    actor: AuthenticatedActor,
    dto: AdminRecordPaymentDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<RecordPaymentResult>>> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce<ApiBody<RecordPaymentResult>>(
      {
        dataSource: ds,
        actorId: actor.userId,
        tenantScope: gymId,
        endpoint: 'POST /api/v1/admin/finance/payments',
        idempotencyKey,
        payload: dto,
      },
      async () => {
        const data = await this.unitOfWork.execute(ds, (session) =>
          this.executeRecordTx(session.manager, actor, gymId, dto, requestId),
        );
        await this.bumpCachesAfterCommit(gymId);
        return {
          statusCode: HttpStatus.CREATED,
          body: {
            success: true,
            message: 'Payment recorded and balanced ledger journal posted.',
            data,
            requestId,
          },
        };
      },
    );
  }

  private async executeRecordTx(
    manager: EntityManager,
    actor: AuthenticatedActor,
    gymId: string,
    dto: AdminRecordPaymentDto,
    requestId: string,
  ): Promise<RecordPaymentResult> {
    const branchRows = extractReturningRows<{ id: string }>(
      await manager.query(
        `SELECT "id" FROM "branches" WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "is_active" = true AND "deleted_at" IS NULL LIMIT 1`,
        [dto.branchId, gymId],
      ),
    );
    if (branchRows.length === 0) {
      throw new NotFoundException({
        message: 'Branch not found for this gym.',
        error: ERROR_CATEGORIES.NOT_FOUND,
        errorCode: 'FINANCE_PAYMENTS.BRANCH.NOT_FOUND',
        statusCode: HttpStatus.NOT_FOUND,
      });
    }
    const memberRows = extractReturningRows<{ id: string; branch_id: string }>(
      await manager.query(
        `SELECT "id", "branch_id" FROM "members" WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "deleted_at" IS NULL LIMIT 1`,
        [dto.memberId, gymId],
      ),
    );
    const member = memberRows[0];
    if (!member) {
      throw new NotFoundException({
        message: 'Member not found for this gym.',
        error: ERROR_CATEGORIES.NOT_FOUND,
        errorCode: 'FINANCE_PAYMENTS.MEMBER.NOT_FOUND',
        statusCode: HttpStatus.NOT_FOUND,
      });
    }
    if (member.branch_id !== dto.branchId) {
      throw new ConflictException({
        message: 'Member belongs to a different branch than the selected payment branch.',
        error: ERROR_CATEGORIES.CONFLICT,
        errorCode: 'FINANCE_PAYMENTS.MEMBER.BRANCH_MISMATCH',
        statusCode: HttpStatus.CONFLICT,
      });
    }

    // Runtime enforcement of configured receipt prefix from tenant_settings.
    const settingRows = extractReturningRows<{ setting_value_json: Record<string, unknown> | null }>(
      await manager.query(
        `SELECT "setting_value_json" FROM "tenant_settings" WHERE "gym_id" = $1::uuid AND "setting_key" = 'payment' AND "deleted_at" IS NULL LIMIT 1`,
        [gymId],
      ),
    );
    const rawPrefix = settingRows[0]?.setting_value_json?.['receiptPrefix'] ?? settingRows[0]?.setting_value_json?.['receipt_prefix'];
    const cleanPrefix = typeof rawPrefix === 'string' && /^[A-Z0-9_-]{1,12}$/i.test(rawPrefix.trim())
      ? rawPrefix.trim().toUpperCase()
      : 'RCP';

    const paymentId = generateUuidV4();
    const journalId = generateUuidV4();
    const shortTag = paymentId.slice(0, 8).toUpperCase();
    const invoiceNumber = `INV-${shortTag}`;
    const receiptNumber = `${cleanPrefix}-${shortTag}`;
    const currency = (dto.currency ?? 'INR').toUpperCase();
    const taxRateBps = dto.taxRateBps ?? 0;
    const gstAmountMinor = taxRateBps > 0 ? Math.round((dto.amountMinor * taxRateBps) / (10_000 + taxRateBps)) : 0;

    await manager.query(
      `INSERT INTO "payments"
         ("id", "gym_id", "branch_id", "member_id", "amount_minor", "fee_minor", "currency",
          "method", "status", "reference_code", "paid_at", "invoice_number", "receipt_number",
          "gst_amount_minor", "tax_rate_bps", "discount_minor", "notes")
       VALUES
         ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::integer, 0, $6,
          $7::"payments_method_enum", 'PAID'::"payments_status_enum", $8, now(), $9, $10,
          $11::integer, $12::integer, 0, $13)`,
      [
        paymentId, gymId, dto.branchId, dto.memberId, dto.amountMinor, currency,
        dto.method, dto.referenceCode ?? null, invoiceNumber, receiptNumber,
        gstAmountMinor, taxRateBps, dto.notes ?? null,
      ],
    );

    const isCash = dto.method === 'CASH';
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

    const netRevenueMinor = Math.max(0, dto.amountMinor - gstAmountMinor);
    const narration = `Manual collection ${invoiceNumber}`.slice(0, 300);
    await manager.query(
      `INSERT INTO "ledger_entries"
         ("gym_id", "branch_id", "journal_id", "account_id", "direction", "amount_minor", "currency",
          "entry_type", "reference_type", "reference_id", "member_id", "payment_method", "narration")
       VALUES
         ($1::uuid, $2::uuid, $3::uuid, $4::uuid, 'DEBIT'::"ledger_entry_direction_enum", $5::bigint, $6,
          'PAYMENT_RECEIVED', 'PAYMENT', $7::uuid, $8::uuid, $9, $10)`,
      [gymId, dto.branchId, journalId, assetAcctId, String(dto.amountMinor), currency, paymentId, dto.memberId, dto.method, narration],
    );
    if (netRevenueMinor > 0) {
      await manager.query(
        `INSERT INTO "ledger_entries"
           ("gym_id", "branch_id", "journal_id", "account_id", "direction", "amount_minor", "currency",
            "entry_type", "reference_type", "reference_id", "member_id", "payment_method", "narration")
         VALUES
           ($1::uuid, $2::uuid, $3::uuid, $4::uuid, 'CREDIT'::"ledger_entry_direction_enum", $5::bigint, $6,
            'PAYMENT_RECEIVED', 'PAYMENT', $7::uuid, $8::uuid, $9, $10)`,
        [gymId, dto.branchId, journalId, revAcctId, String(netRevenueMinor), currency, paymentId, dto.memberId, dto.method, narration],
      );
    }
    if (gstAmountMinor > 0) {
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
           ($1::uuid, $2::uuid, $3::uuid, $4::uuid, 'CREDIT'::"ledger_entry_direction_enum", $5::bigint, $6,
            'PAYMENT_RECEIVED', 'PAYMENT', $7::uuid, $8::uuid, $9, $10)`,
        [gymId, dto.branchId, journalId, gstAcctId, String(gstAmountMinor), currency, paymentId, dto.memberId, dto.method, narration],
      );
    }

    const payload = { paymentId, journalId, invoiceNumber, receiptNumber, amountMinor: dto.amountMinor, gstAmountMinor, currency, method: dto.method, status: 'PAID' };
    await manager.getRepository(EventsOutboxEntity).insert({
      eventId: generateUuidV4(),
      eventName: 'FINANCE.PAYMENT.RECORDED',
      eventVersion: 1,
      gymId,
      branchId: dto.branchId,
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
      branchId: dto.branchId,
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'FINANCE.PAYMENT.RECORDED',
      entityType: 'payments',
      entityId: paymentId,
      oldValue: null,
      newValue: payload as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: requestId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    });

    return { paymentId, invoiceNumber, receiptNumber, journalId, amountMinor: dto.amountMinor, gstAmountMinor, currency, status: 'PAID' };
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
