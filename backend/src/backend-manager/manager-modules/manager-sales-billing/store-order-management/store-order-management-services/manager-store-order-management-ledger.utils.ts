// RESPONSIBILITY: Local balanced double-entry reversal ledger and coupon-redemption reversal helpers for store order cancel/return (Rules 109, 119).
// FLOW: ManagerStoreOrderManagementLifecycleService -> ledger.utils -> TENANT_DB (ledger_accounts, ledger_entries, coupons, coupon_redemptions) inside caller TX.

import { HttpStatus, InternalServerErrorException } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import type { EntityManager } from 'typeorm';

const COUPON_NOTE_PATTERN = /\bCOUPON:([A-Z0-9_-]{1,40})\(-(\d+)\)/;

export interface ParsedCouponNote {
  readonly code: string;
  readonly discountMinor: number;
}

/** Extracts POS-recorded coupon code and minor-unit discount from store_orders.notes. */
export function parseAppliedCouponNote(notes: string | null | undefined): ParsedCouponNote | null {
  const match = notes ? COUPON_NOTE_PATTERN.exec(notes) : null;
  if (!match?.[1]) return null;
  const discountMinor = Number(match[2]);
  return Number.isSafeInteger(discountMinor) && discountMinor >= 0 ? { code: match[1], discountMinor } : null;
}

/** Reverses a store-order coupon redemption once and decrements coupons.used_count atomically inside caller TX. */
export async function reverseAppliedStoreCoupon(
  manager: EntityManager,
  input: { gymId: string; memberId: string | null; notes: string | null | undefined },
): Promise<string | null> {
  const parsed = parseAppliedCouponNote(input.notes);
  if (!parsed) return null;
  const coupon = extractReturningRows<{ id: string }>(
    await manager.query(
      `SELECT "id" FROM "coupons" WHERE "gym_id" = $1::uuid AND UPPER("code") = $2 AND "deleted_at" IS NULL LIMIT 1 FOR UPDATE`,
      [input.gymId, parsed.code],
    ),
  )[0];
  if (!coupon) return null;
  if (input.memberId) {
    const reversed = extractReturningRows<{ id: string }>(
      await manager.query(
        `WITH target AS (
           SELECT "id" FROM "coupon_redemptions"
           WHERE "gym_id" = $1::uuid AND "coupon_id" = $2::uuid AND "member_id" = $3::uuid
             AND "payment_id" IS NULL AND "reversed_at" IS NULL AND "discount_minor" = $4::int
           ORDER BY "created_at" DESC LIMIT 1 FOR UPDATE
         )
         UPDATE "coupon_redemptions" SET "reversed_at" = now()
         WHERE "id" IN (SELECT "id" FROM target) RETURNING "id"`,
        [input.gymId, coupon.id, input.memberId, parsed.discountMinor],
      ),
    );
    if (reversed.length === 0) return null;
  }
  await manager.query(
    `UPDATE "coupons" SET "used_count" = GREATEST("used_count" - 1, 0), "updated_at" = now()
     WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "used_count" > 0`,
    [coupon.id, input.gymId],
  );
  return parsed.code;
}

/** Ensures a gym-scoped system ledger account exists or throws 500 fail-loudly. */
export async function ensureStoreOrderLedgerAccount(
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
      `INSERT INTO "ledger_accounts" ("gym_id", "code", "name", "account_type", "is_system") VALUES ($1::uuid, $2, $3, $4::"ledger_account_type_enum", true) ON CONFLICT DO NOTHING RETURNING "id"`,
      [gymId, code, name, accountType],
    ),
  )[0]?.id;
  const resolved = created ?? (await pick());
  if (!resolved) {
    throw new InternalServerErrorException({ message: 'Required ledger account could not be initialized.', error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, errorCode: 'FINANCE_LEDGER.ACCOUNT.INIT_FAILED', statusCode: HttpStatus.INTERNAL_SERVER_ERROR });
  }
  return resolved;
}

/** Posts balanced reversal journal CREDIT(ASSET) = DEBIT(REV_STORE_SALES) + DEBIT(TAX_GST_OUTPUT). */
export async function postStoreOrderReversalLedger(
  manager: EntityManager,
  input: {
    gymId: string; branchId: string; orderId: string; memberId: string | null; method: string;
    totalMinor: number; netMinor: number; gstMinor: number; currency: string; entryType: string; narration: string;
  },
): Promise<string> {
  const journalId = generateUuidV4();
  const isCash = input.method === 'CASH';
  const legSql = `INSERT INTO "ledger_entries" ("gym_id","branch_id","journal_id","account_id","direction","amount_minor","currency","entry_type","reference_type","reference_id","member_id","payment_method","narration")
    VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::"ledger_entry_direction_enum",$6::bigint,$7,$8,'STORE_ORDER',$9::uuid,$10::uuid,$11,$12)`;
  const assetId = await ensureStoreOrderLedgerAccount(manager, input.gymId, isCash ? 'ASSET_CASH' : 'ASSET_BANK', isCash ? 'Cash in Hand' : 'Bank & Digital Collections', 'ASSET');
  const revId = await ensureStoreOrderLedgerAccount(manager, input.gymId, 'REV_STORE_SALES', 'Retail Store Sales Revenue', 'REVENUE');
  await manager.query(legSql, [input.gymId, input.branchId, journalId, assetId, 'CREDIT', String(input.totalMinor), input.currency, input.entryType, input.orderId, input.memberId, input.method, input.narration]);
  if (input.netMinor > 0) await manager.query(legSql, [input.gymId, input.branchId, journalId, revId, 'DEBIT', String(input.netMinor), input.currency, input.entryType, input.orderId, input.memberId, input.method, input.narration]);
  if (input.gstMinor > 0) {
    const gstId = await ensureStoreOrderLedgerAccount(manager, input.gymId, 'TAX_GST_OUTPUT', 'GST Output Tax Liability', 'LIABILITY');
    await manager.query(legSql, [input.gymId, input.branchId, journalId, gstId, 'DEBIT', String(input.gstMinor), input.currency, input.entryType, input.orderId, input.memberId, input.method, input.narration]);
  }
  return journalId;
}
