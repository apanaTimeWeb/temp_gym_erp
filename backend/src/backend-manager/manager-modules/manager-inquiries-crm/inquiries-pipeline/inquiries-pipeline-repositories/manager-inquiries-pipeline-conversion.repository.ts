// RESPONSIBILITY: Atomic SQL persistence for lead-to-member conversion (members, subscriptions, payments, balanced ledger_entries — Rule 119).
// FLOW: Orchestrator -> UnitOfWork -> ConversionRepo -> TENANT_DB (zero sibling TS imports, verified schema).

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import {
  INQUIRY_LEDGER_ACCOUNTS,
  InquiryPaymentMethod,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-constants/manager-inquiries-pipeline.constants';

import type {
  ConversionMemberInsertInput,
  ConversionPaymentLedgerInput,
  ConversionSubscriptionInsertInput,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-types/manager-inquiries-pipeline.types';
import type { EntityManager } from 'typeorm';

/** Concern-split repository executing atomic member, subscription, payment, and ledger inserts inside UnitOfWork. */
@Injectable()
export class ManagerInquiriesPipelineConversionRepository {
  /** Inserts the newly converted active member and returns its generated UUID (resolves TENANT_DB.staff.id for FK_members_added_by_staff). */
  async insertMember(manager: EntityManager, input: ConversionMemberInsertInput): Promise<string> {
    const staffRaw: unknown = await manager.query(
      `SELECT "id" FROM "staff" WHERE "gym_id" = $1::uuid AND "user_id" = $2::uuid AND "deleted_at" IS NULL LIMIT 1`,
      [input.gymId, input.addedBy],
    );
    const addedByStaffId = extractReturningRows<{ id: string }>(staffRaw)[0]?.id ?? null;
    const raw: unknown = await manager.query(
      `INSERT INTO "members" (
         "gym_id", "branch_id", "member_code", "full_name", "email", "phone", "gender",
         "cached_due_minor", "cached_paid_minor", "currency", "status", "joined_date",
         "address", "aadhaar_encrypted", "medical_history", "referral_source", "added_by"
       )
       VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6, $7, $8::int, $9::int, $10, 'ACTIVE'::"members_status_enum", $11::date, $12, $13, $14, $15, $16::uuid)
       RETURNING "id"`,
      [
        input.gymId, input.branchId, input.memberCode, input.fullName, input.email, input.phone,
        input.gender, input.cachedDueMinor, input.cachedPaidMinor, input.currency, input.joinedDate,
        input.address, input.aadhaarEncrypted, input.medicalHistory, input.referralSource, addedByStaffId,
      ],
    );
    return String(extractReturningRows<{ id: string }>(raw)[0]?.id ?? '');
  }

  /** Inserts the active member_subscriptions contract linked to the new member and plan. */
  async insertSubscription(manager: EntityManager, input: ConversionSubscriptionInsertInput): Promise<string> {
    const raw: unknown = await manager.query(
      `INSERT INTO "member_subscriptions" (
         "gym_id", "branch_id", "member_id", "plan_id", "total_minor", "paid_minor", "due_minor", "currency", "start_date", "end_date", "status"
       )
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::int, $6::int, $7::int, $8, $9::date, $10::date, 'ACTIVE'::"member_subs_status_enum")
       RETURNING "id"`,
      [
        input.gymId, input.branchId, input.memberId, input.planId,
        input.totalMinor, input.paidMinor, input.dueMinor, input.currency, input.startDate, input.endDate,
      ],
    );
    return String(extractReturningRows<{ id: string }>(raw)[0]?.id ?? '');
  }

  /** Inserts initial PAID payment plus balanced DEBIT/CREDIT double-entry ledger rows (Rule 119). */
  async insertPaymentAndBalancedLedger(manager: EntityManager, input: ConversionPaymentLedgerInput): Promise<string> {
    const paymentRaw: unknown = await manager.query(
      `INSERT INTO "payments" (
         "gym_id", "branch_id", "member_id", "subscription_id", "plan_id", "amount_minor", "currency", "method", "status", "notes", "paid_at"
       )
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::int, $7, $8::"payments_method_enum", 'PAID'::"payments_status_enum", $9, now())
       RETURNING "id"`,
      [input.gymId, input.branchId, input.memberId, input.subscriptionId, input.planId, input.amountMinor, input.currency, input.method, input.notes],
    );
    const paymentId = String(extractReturningRows<{ id: string }>(paymentRaw)[0]?.id ?? '');
    const isCash = input.method === InquiryPaymentMethod.CASH;
    const debitAccountId = await this.ensureSystemAccount(
      manager, input.gymId,
      isCash ? INQUIRY_LEDGER_ACCOUNTS.CASH_CODE : INQUIRY_LEDGER_ACCOUNTS.BANK_CODE,
      isCash ? INQUIRY_LEDGER_ACCOUNTS.CASH_NAME : INQUIRY_LEDGER_ACCOUNTS.BANK_NAME,
      'ASSET',
    );
    const revenueAccountId = await this.ensureSystemAccount(
      manager, input.gymId, INQUIRY_LEDGER_ACCOUNTS.MEMBERSHIP_REVENUE_CODE, INQUIRY_LEDGER_ACCOUNTS.MEMBERSHIP_REVENUE_NAME, 'REVENUE',
    );
    const journalId = generateUuidV4();
    await manager.query(
      `INSERT INTO "ledger_entries" (
         "gym_id", "branch_id", "journal_id", "account_id", "direction", "amount_minor", "currency", "entry_type", "reference_type", "reference_id", "member_id", "payment_method", "narration"
       )
       VALUES
         ($1::uuid, $2::uuid, $3::uuid, $4::uuid, 'DEBIT'::"ledger_entry_direction_enum", $6::bigint, $7, 'MEMBERSHIP_PAYMENT', 'PAYMENT', $8::uuid, $9::uuid, $10, $11),
         ($1::uuid, $2::uuid, $3::uuid, $5::uuid, 'CREDIT'::"ledger_entry_direction_enum", $6::bigint, $7, 'MEMBERSHIP_PAYMENT', 'PAYMENT', $8::uuid, $9::uuid, $10, $11)`,
      [input.gymId, input.branchId, journalId, debitAccountId, revenueAccountId, String(input.amountMinor), input.currency, paymentId, input.memberId, input.method, input.notes],
    );
    return paymentId;
  }

  private async ensureSystemAccount(
    manager: EntityManager, gymId: string, code: string, name: string, accountType: 'ASSET' | 'REVENUE',
  ): Promise<string> {
    const existingRaw: unknown = await manager.query(
      `SELECT "id" FROM "ledger_accounts" WHERE "gym_id" = $1::uuid AND "code" = $2 AND "deleted_at" IS NULL LIMIT 1`,
      [gymId, code],
    );
    const existingId = extractReturningRows<{ id: string }>(existingRaw)[0]?.id;
    if (existingId) return existingId;
    const insertedRaw: unknown = await manager.query(
      `INSERT INTO "ledger_accounts" ("gym_id", "code", "name", "account_type", "is_system")
       VALUES ($1::uuid, $2, $3, $4::"ledger_account_type_enum", true) ON CONFLICT DO NOTHING RETURNING "id"`,
      [gymId, code, name, accountType],
    );
    const insertedId = extractReturningRows<{ id: string }>(insertedRaw)[0]?.id;
    if (insertedId) return insertedId;
    const retryRaw: unknown = await manager.query(
      `SELECT "id" FROM "ledger_accounts" WHERE "gym_id" = $1::uuid AND "code" = $2 AND "deleted_at" IS NULL LIMIT 1`,
      [gymId, code],
    );
    return String(extractReturningRows<{ id: string }>(retryRaw)[0]?.id ?? '');
  }
}
