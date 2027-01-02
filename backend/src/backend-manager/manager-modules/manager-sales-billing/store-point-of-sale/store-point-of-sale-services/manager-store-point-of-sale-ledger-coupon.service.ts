// RESPONSIBILITY: Pure-SQL 4-predicate coupon validation/redemption and balanced double-entry POS ledger helper (Rules 109, 119).
// FLOW: POS Orchestrator/CommandController -> LedgerCouponService -> TENANT_DB (coupons, coupon_redemptions, ledger_accounts, ledger_entries).

import { BadRequestException, HttpStatus, Injectable, InternalServerErrorException } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { formatDateInTimezone } from '@/core/utils/date-timezone.utils';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { STORE_POS_LIMITS } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-constants/manager-store-point-of-sale.constants';

import type { EntityManager } from 'typeorm';

interface CouponRow {
  id: string;
  code: string;
  discount_type: 'FLAT' | 'PERCENT';
  discount_value_minor: number | string;
  discount_percent: number | string;
  min_order_amount_minor: number | string;
  max_discount_minor: number | string;
  currency: string;
  assigned_branch_ids: unknown;
  valid_from_date: string;
  valid_until_date: string;
  max_uses: number | string | null;
  used_count: number | string;
  status: string;
}

export interface ValidatedCouponResult {
  readonly couponId: string;
  readonly code: string;
  readonly discountType: 'FLAT' | 'PERCENT';
  readonly discountMinor: number;
  readonly currency: string;
  readonly finalSubtotalMinor: number;
}

/** Handles tenant-timezone 4-predicate coupon checks and balanced double-entry POS ledger postings. */
@Injectable()
export class ManagerStorePointOfSaleLedgerCouponService {
  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
  ) {}

  /** Read-only server-side validation for POS UI Apply button (re-verified under FOR UPDATE at checkout). */
  async validateCoupon(codeRaw: string, subtotalMinor: number): Promise<ValidatedCouponResult> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.evaluateCoupon(ds.manager, gymId, branchId, codeRaw, subtotalMinor, false);
  }

  /** Acquires FOR UPDATE lock on coupon, verifies 4 predicates, increments used_count, and records redemption. */
  async redeemCouponLocked(
    manager: EntityManager,
    input: { gymId: string; branchId: string; code: string; subtotalMinor: number; memberId: string | null },
  ): Promise<ValidatedCouponResult> {
    const validated = await this.evaluateCoupon(
      manager,
      input.gymId,
      input.branchId,
      input.code,
      input.subtotalMinor,
      true,
    );
    const updatedRows = extractReturningRows<{ id: string }>(
      await manager.query(
        `UPDATE "coupons" SET "used_count" = "used_count" + 1, "updated_at" = now()
         WHERE "id" = $1::uuid AND "gym_id" = $2::uuid
           AND ("max_uses" IS NULL OR "used_count" < "max_uses")
         RETURNING "id"`,
        [validated.couponId, input.gymId],
      ),
    );
    if (updatedRows.length !== 1) {
      throw this.couponError('STORE_POS.COUPON.LIMIT_REACHED', 'Coupon usage limit has been reached.');
    }
    if (input.memberId) {
      await manager.query(
        `INSERT INTO "coupon_redemptions" ("gym_id", "branch_id", "coupon_id", "member_id", "payment_id", "discount_minor", "currency")
         VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, NULL, $5::integer, $6)`,
        [input.gymId, input.branchId, validated.couponId, input.memberId, validated.discountMinor, validated.currency],
      );
    }
    return validated;
  }

  /** Posts balanced DEBIT(ASSET) = CREDIT(REV_STORE_SALES) + CREDIT(TAX_GST_OUTPUT) journal atomically (Rule 119). */
  async postBalancedPosSaleLedger(
    manager: EntityManager,
    input: {
      gymId: string;
      branchId: string;
      orderId: string;
      memberId: string | null;
      method: string;
      taxableMinor: number;
      gstMinor: number;
      totalMinor: number;
      currency: string;
      narration: string;
    },
  ): Promise<string | null> {
    if (input.totalMinor <= 0) return null;
    const journalId = generateUuidV4();
    const isCash = input.method === 'CASH';
    const assetId = await this.ensureAccount(
      manager,
      input.gymId,
      isCash ? 'ASSET_CASH' : 'ASSET_BANK',
      isCash ? 'Cash in Hand' : 'Bank & Digital Collections',
      'ASSET',
    );
    const revId = await this.ensureAccount(manager, input.gymId, 'REV_STORE_SALES', 'Retail Store Sales Revenue', 'REVENUE');

    await manager.query(
      `INSERT INTO "ledger_entries"
         ("gym_id", "branch_id", "journal_id", "account_id", "direction", "amount_minor", "currency",
          "entry_type", "reference_type", "reference_id", "member_id", "payment_method", "narration")
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, 'DEBIT'::"ledger_entry_direction_enum", $5::bigint, $6,
               'STORE_SALE', 'STORE_ORDER', $7::uuid, $8::uuid, $9, $10)`,
      [input.gymId, input.branchId, journalId, assetId, String(input.totalMinor), input.currency, input.orderId, input.memberId, input.method, input.narration],
    );
    if (input.taxableMinor > 0) {
      await manager.query(
        `INSERT INTO "ledger_entries"
           ("gym_id", "branch_id", "journal_id", "account_id", "direction", "amount_minor", "currency",
            "entry_type", "reference_type", "reference_id", "member_id", "payment_method", "narration")
         VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, 'CREDIT'::"ledger_entry_direction_enum", $5::bigint, $6,
                 'STORE_SALE', 'STORE_ORDER', $7::uuid, $8::uuid, $9, $10)`,
        [input.gymId, input.branchId, journalId, revId, String(input.taxableMinor), input.currency, input.orderId, input.memberId, input.method, input.narration],
      );
    }
    if (input.gstMinor > 0) {
      const gstId = await this.ensureAccount(manager, input.gymId, 'TAX_GST_OUTPUT', 'GST Output Tax Liability', 'LIABILITY');
      await manager.query(
        `INSERT INTO "ledger_entries"
           ("gym_id", "branch_id", "journal_id", "account_id", "direction", "amount_minor", "currency",
            "entry_type", "reference_type", "reference_id", "member_id", "payment_method", "narration")
         VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, 'CREDIT'::"ledger_entry_direction_enum", $5::bigint, $6,
                 'STORE_SALE_GST', 'STORE_ORDER', $7::uuid, $8::uuid, $9, $10)`,
        [input.gymId, input.branchId, journalId, gstId, String(input.gstMinor), input.currency, input.orderId, input.memberId, input.method, input.narration],
      );
    }
    return journalId;
  }

  private async evaluateCoupon(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    codeRaw: string,
    subtotalMinor: number,
    forUpdate: boolean,
  ): Promise<ValidatedCouponResult> {
    if (!Number.isSafeInteger(subtotalMinor) || subtotalMinor < 0) {
      throw this.couponError('STORE_POS.COUPON.INVALID_SUBTOTAL', 'Order subtotal must be a non-negative integer.');
    }
    const code = codeRaw.trim().toUpperCase();
    const row = extractReturningRows<CouponRow>(
      await manager.query(
        `SELECT "id", "code", "discount_type", "discount_value_minor", "discount_percent",
                "min_order_amount_minor", "max_discount_minor", "currency", "assigned_branch_ids",
                "valid_from_date"::text, "valid_until_date"::text, "max_uses", "used_count", "status"
         FROM "coupons"
         WHERE "gym_id" = $1::uuid AND UPPER("code") = $2 AND "deleted_at" IS NULL
         LIMIT 1 ${forUpdate ? 'FOR UPDATE' : ''}`,
        [gymId, code],
      ),
    )[0];
    if (!row || row.status !== 'ACTIVE') {
      throw this.couponError('STORE_POS.COUPON.INVALID', 'Coupon code is invalid or inactive.');
    }

    const assigned = Array.isArray(row.assigned_branch_ids) ? row.assigned_branch_ids : ['all'];
    if (!assigned.includes('all') && !assigned.includes(branchId)) {
      throw this.couponError('STORE_POS.COUPON.BRANCH_NOT_ALLOWED', 'Coupon is not valid for this branch.');
    }

    const todayRow = extractReturningRows<{ today: string }>(
      await manager.query(
        `SELECT TO_CHAR(NOW() AT TIME ZONE COALESCE(
           (SELECT "business_timezone" FROM "tenant_settings" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL LIMIT 1),
           'Asia/Kolkata'
         ), 'YYYY-MM-DD') AS "today"`,
        [gymId],
      ),
    )[0];
    const today = todayRow?.today ?? formatDateInTimezone(new Date(), STORE_POS_LIMITS.DEFAULT_TIMEZONE);
    if (today < row.valid_from_date || today > row.valid_until_date) {
      throw this.couponError('STORE_POS.COUPON.EXPIRED', 'Coupon is outside its valid date range.');
    }
    if (row.max_uses !== null && Number(row.used_count) >= Number(row.max_uses)) {
      throw this.couponError('STORE_POS.COUPON.LIMIT_REACHED', 'Coupon usage limit has been reached.');
    }
    const minOrder = Number(row.min_order_amount_minor ?? 0);
    if (subtotalMinor < minOrder) {
      throw this.couponError('STORE_POS.COUPON.MIN_ORDER_NOT_MET', 'Order subtotal does not meet the minimum amount for this coupon.');
    }

    let discountMinor = 0;
    if (row.discount_type === 'PERCENT') {
      const pct = Number(row.discount_percent ?? 0);
      discountMinor = Number.isInteger(pct) && pct >= 0
        ? Number((BigInt(subtotalMinor) * BigInt(pct) + 50n) / 100n)
        : Math.round((subtotalMinor * pct) / 100);
      const maxCap = Number(row.max_discount_minor ?? 0);
      if (maxCap > 0) discountMinor = Math.min(discountMinor, maxCap);
    } else {
      discountMinor = Number(row.discount_value_minor ?? 0);
    }
    discountMinor = Math.max(0, Math.min(discountMinor, subtotalMinor));

    return {
      couponId: row.id,
      code: row.code,
      discountType: row.discount_type,
      discountMinor,
      currency: row.currency || 'INR',
      finalSubtotalMinor: Math.max(0, subtotalMinor - discountMinor),
    };
  }

  private couponError(errorCode: string, message: string): BadRequestException {
    return new BadRequestException({ message, error: ERROR_CATEGORIES.VALIDATION_ERROR, errorCode, statusCode: HttpStatus.BAD_REQUEST });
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
