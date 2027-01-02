// RESPONSIBILITY: Local WET balanced double-entry ledger helpers for manager members-directory writes (Rule 119).
// FLOW: WriteRepo / AssignmentsRepo -> postBalancedMembershipLedger() -> ledger_accounts / ledger_entries inside caller TX.

import { BadRequestException, HttpStatus, InternalServerErrorException } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import type { DbPaymentMethod } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-types/manager-members-directory.types';
import type { EntityManager } from 'typeorm';

export interface MembershipLedgerEntryInput {
  readonly gymId: string;
  readonly branchId: string;
  readonly memberId: string;
  readonly paymentId: string;
  readonly amountMinor: number;
  readonly currency: string;
  readonly method: DbPaymentMethod;
  readonly narration: string;
}

/** Ensures a gym-scoped system ledger account exists safely under concurrent inserts. */
export async function ensureMembershipSystemAccount(
  manager: EntityManager,
  gymId: string,
  code: string,
  name: string,
  accountType: 'ASSET' | 'REVENUE',
): Promise<string> {
  const pick = async (): Promise<string | undefined> =>
    extractReturningRows<{ id: string }>(
      await manager.query(
        `SELECT "id" FROM "ledger_accounts" WHERE "gym_id" = $1::uuid AND "code" = $2 AND "deleted_at" IS NULL LIMIT 1`,
        [gymId, code],
      ),
    )[0]?.id;

  const existingId = await pick();
  if (existingId) return existingId;

  const insertedId = extractReturningRows<{ id: string }>(
    await manager.query(
      `INSERT INTO "ledger_accounts" ("gym_id", "code", "name", "account_type", "is_system")
       VALUES ($1::uuid, $2, $3, $4::"ledger_account_type_enum", true)
       ON CONFLICT DO NOTHING
       RETURNING "id"`,
      [gymId, code, name, accountType],
    ),
  )[0]?.id;
  const resolved = insertedId ?? (await pick());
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

/** Posts balanced DEBIT (ASSET_CASH/ASSET_BANK) and CREDIT (REV_MEMBERSHIP) rows atomically (Rule 119). */
export async function postBalancedMembershipLedger(
  manager: EntityManager,
  input: MembershipLedgerEntryInput,
): Promise<void> {
  if (!Number.isSafeInteger(input.amountMinor) || input.amountMinor <= 0) {
    throw new BadRequestException({
      message: 'Ledger entry amount must be a positive integer in minor units.',
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: 'FINANCE_LEDGER.AMOUNT.INVALID',
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
  const isCash = input.method === 'CASH';
  const debitAccountId = await ensureMembershipSystemAccount(
    manager,
    input.gymId,
    isCash ? 'ASSET_CASH' : 'ASSET_BANK',
    isCash ? 'Cash in Hand' : 'Bank & Digital Collections',
    'ASSET',
  );
  const revenueAccountId = await ensureMembershipSystemAccount(
    manager,
    input.gymId,
    'REV_MEMBERSHIP',
    'Membership Subscription Revenue',
    'REVENUE',
  );
  await manager.query(
    `INSERT INTO "ledger_entries" ("gym_id","branch_id","journal_id","account_id","direction","amount_minor","currency","entry_type","reference_type","reference_id","member_id","payment_method","narration")
     VALUES
       ($1::uuid,$2::uuid,$3::uuid,$4::uuid,'DEBIT'::"ledger_entry_direction_enum",$6::bigint,$7,'MEMBERSHIP_PAYMENT','PAYMENT',$8::uuid,$9::uuid,$10,$11),
       ($1::uuid,$2::uuid,$3::uuid,$5::uuid,'CREDIT'::"ledger_entry_direction_enum",$6::bigint,$7,'MEMBERSHIP_PAYMENT','PAYMENT',$8::uuid,$9::uuid,$10,$11)`,
    [
      input.gymId,
      input.branchId,
      generateUuidV4(),
      debitAccountId,
      revenueAccountId,
      String(input.amountMinor),
      input.currency,
      input.paymentId,
      input.memberId,
      input.method,
      input.narration,
    ],
  );
}
