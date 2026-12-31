// RESPONSIBILITY: Atomic SQL writes for immutable double-entry ledger_entries, salary_advances, and staff_dues (Rules 7, 109, 119).
// FLOW: Orchestrator -> UnitOfWork -> LedgerWriteRepository -> TENANT_DB (balanced DEBIT=CREDIT journals).

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import type { PayrollPaymentModeCode } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-constants/manager-payroll-and-ledger.constants';
import type { PayrollRawRow } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-types/manager-payroll-and-ledger.types';
import type { EntityManager } from 'typeorm';

export interface JournalPostingInput {
  gymId: string;
  branchId: string;
  debitAccountId: string;
  creditAccountId: string;
  debitStaffId: string | null;
  creditStaffId: string | null;
  amountMinor: number;
  currency: string;
  entryType: string;
  referenceType: string;
  referenceId: string;
  paymentMethod: PayrollPaymentModeCode | null;
  narration: string | null;
}

/** Concern-split repository maintaining balanced immutable ledger journals and staff advance/due records. */
@Injectable()
export class ManagerPayrollAndLedgerLedgerWriteRepository {
  /** Idempotently ensures a system Chart of Accounts row exists for the gym. */
  async ensureSystemAccount(
    manager: EntityManager,
    gymId: string,
    code: string,
    name: string,
    accountType: 'ASSET' | 'LIABILITY' | 'REVENUE' | 'EXPENSE',
  ): Promise<string> {
    await manager.query(
      `INSERT INTO "ledger_accounts" ("gym_id", "code", "name", "account_type", "is_system")
       VALUES ($1::uuid, $2, $3, $4::"ledger_account_type_enum", true)
       ON CONFLICT ("gym_id", "code") WHERE "deleted_at" IS NULL DO NOTHING`,
      [gymId, code, name, accountType],
    );
    const raw: unknown = await manager.query(
      `SELECT "id" FROM "ledger_accounts" WHERE "gym_id" = $1::uuid AND "code" = $2 AND "deleted_at" IS NULL LIMIT 1`,
      [gymId, code],
    );
    const id = extractReturningRows<{ id: string }>(raw)[0]?.id;
    if (!id) throw new Error(`ledger_accounts lookup failed for ${code}`);
    return id;
  }

  /** Appends one balanced DEBIT + CREDIT immutable ledger_entries pair sharing journal_id. */
  async postBalancedJournal(manager: EntityManager, input: JournalPostingInput): Promise<string> {
    const journalId = generateUuidV4();
    const legSql = `
      INSERT INTO "ledger_entries" (
        "gym_id", "branch_id", "journal_id", "account_id", "direction", "amount_minor",
        "currency", "entry_type", "reference_type", "reference_id", "staff_id", "payment_method", "narration"
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::"ledger_entry_direction_enum", $6::bigint, $7, $8, $9, $10::uuid, $11::uuid, $12, $13)`;
    await manager.query(legSql, [
      input.gymId, input.branchId, journalId, input.debitAccountId, 'DEBIT', String(input.amountMinor),
      input.currency, input.entryType, input.referenceType, input.referenceId, input.debitStaffId, input.paymentMethod, input.narration,
    ]);
    await manager.query(legSql, [
      input.gymId, input.branchId, journalId, input.creditAccountId, 'CREDIT', String(input.amountMinor),
      input.currency, input.entryType, input.referenceType, input.referenceId, input.creditStaffId, input.paymentMethod, input.narration,
    ]);
    return journalId;
  }

  /** Inserts a DISBURSED salary advance row and returns its UUID. */
  async insertDisbursedAdvance(
    manager: EntityManager,
    input: {
      gymId: string; branchId: string; staffId: string; amountMinor: number; currency: string;
      notes: string | null; paymentMode: PayrollPaymentModeCode | null; referenceCode: string | null; actorId: string;
    },
  ): Promise<string> {
    const raw: unknown = await manager.query(
      `INSERT INTO "salary_advances" (
         "gym_id", "branch_id", "staff_id", "amount_minor", "currency", "notes",
         "payment_mode", "disbursed_at", "reference_code", "recorded_by_user_id", "status"
       ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::int, $5, $6, $7, now(), $8, $9::uuid, 'DISBURSED'::salary_advances_status_enum)
       RETURNING "id"`,
      [input.gymId, input.branchId, input.staffId, input.amountMinor, input.currency, input.notes, input.paymentMode, input.referenceCode, input.actorId],
    );
    const id = extractReturningRows<{ id: string }>(raw)[0]?.id;
    if (!id) throw new Error('salary_advances INSERT returned no id');
    return id;
  }

  /** Locks all pending payroll rows for a staff member oldest-first (FIFO settlement). */
  async lockPendingPayrollsByStaff(manager: EntityManager, gymId: string, branchId: string, staffId: string): Promise<PayrollRawRow[]> {
    const raw: unknown = await manager.query(
      `SELECT "id", "staff_id", "period_month", "total_minor", "paid_minor", "pending_minor",
              "currency", "status", "paid_at", "payment_mode", "notes"
       FROM "payrolls"
       WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "staff_id" = $3::uuid
         AND "pending_minor" > 0 AND "deleted_at" IS NULL
       ORDER BY "period_month" ASC, "id" ASC
       FOR UPDATE`,
      [gymId, branchId, staffId],
    );
    return extractReturningRows<PayrollRawRow>(raw);
  }

  /** Locks open/partial staff_dues FIFO FOR UPDATE to serialize against Admin dues/pay (BUG-0262). */
  async lockOpenDuesByStaff(manager: EntityManager, gymId: string, staffId: string, currency: string): Promise<Array<{ id: string; due_minor: number; settled_minor: number }>> {
    const raw: unknown = await manager.query(
      `SELECT "id", "due_minor", "settled_minor" FROM "staff_dues"
       WHERE "gym_id" = $1::uuid AND "staff_id" = $2::uuid AND "currency" = $3
         AND "status" <> 'SETTLED'::staff_dues_status_enum AND "deleted_at" IS NULL
       ORDER BY "created_at" ASC, "id" ASC FOR UPDATE`,
      [gymId, staffId, currency],
    );
    return extractReturningRows<{ id: string; due_minor: number; settled_minor: number }>(raw);
  }

  /** Settles an existing open/partial staff_dues row atomically (BUG-0262). */
  async updateSettledDueRow(
    manager: EntityManager,
    input: { id: string; gymId: string; settledMinor: number; status: 'PARTIAL' | 'SETTLED'; notes: string | null; paymentMode: PayrollPaymentModeCode | null; referenceCode: string | null; actorId: string },
  ): Promise<void> {
    await manager.query(
      `UPDATE "staff_dues" SET "settled_minor" = $3::int, "status" = $4::staff_dues_status_enum,
         "last_paid_at" = now(), "recorded_by_user_id" = $5::uuid,
         "payment_mode" = COALESCE($6, "payment_mode"), "notes" = COALESCE($7, "notes"),
         "reference_code" = COALESCE($8, "reference_code"), "updated_at" = now()
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "deleted_at" IS NULL`,
      [input.id, input.gymId, input.settledMinor, input.status, input.actorId, input.paymentMode, input.notes, input.referenceCode],
    );
  }

  /** Records a settled staff_dues entry matching DB CHECK settled_minor <= due_minor. */
  async insertSettledDueRecord(
    manager: EntityManager,
    input: {
      gymId: string; branchId: string; staffId: string; amountMinor: number; currency: string;
      notes: string | null; paymentMode: PayrollPaymentModeCode | null; referenceCode: string | null; actorId: string;
    },
  ): Promise<string> {
    const raw: unknown = await manager.query(
      `INSERT INTO "staff_dues" (
         "gym_id", "branch_id", "staff_id", "due_minor", "settled_minor", "currency",
         "notes", "payment_mode", "last_paid_at", "reference_code", "recorded_by_user_id", "status"
       ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::int, $4::int, $5, $6, $7, now(), $8, $9::uuid, 'SETTLED'::staff_dues_status_enum)
       RETURNING "id"`,
      [input.gymId, input.branchId, input.staffId, input.amountMinor, input.currency, input.notes, input.paymentMode, input.referenceCode, input.actorId],
    );
    const id = extractReturningRows<{ id: string }>(raw)[0]?.id;
    if (!id) throw new Error('staff_dues INSERT returned no id');
    return id;
  }
}
