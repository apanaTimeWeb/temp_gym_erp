// RESPONSIBILITY: Repeat-safe test/disposable-PG seed helper for TENANT_DB.salary_advances (Rules 109, 118).
// FLOW: Disposable PG verifier -> seedSalaryAdvanceFixture().

import {
  SalaryAdvancePaymentMode,
  SalaryAdvanceStatus,
} from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-repositories/salary-advance.entity';

import type { EntityManager } from 'typeorm';

export interface SeedSalaryAdvanceInput {
  readonly id: string;
  readonly gymId: string;
  readonly branchId: string;
  readonly staffId: string;
  readonly amountMinor: number;
  readonly currency?: string;
  readonly reason?: string | null;
  readonly notes?: string | null;
  readonly paymentMode?: SalaryAdvancePaymentMode | null;
  readonly disbursedAt?: string | null;
  readonly referenceCode?: string | null;
  readonly recordedByUserId?: string | null;
  readonly status?: SalaryAdvanceStatus;
}

/** Inserts or keeps existing salary advance row idempotently by primary key `id`. */
export async function seedSalaryAdvanceFixture(manager: EntityManager, input: SeedSalaryAdvanceInput): Promise<string> {
  await manager.query(
    `INSERT INTO "salary_advances" (
       "id","gym_id","branch_id","staff_id","amount_minor","currency","reason","notes",
       "payment_mode","disbursed_at","reference_code","recorded_by_user_id","status"
     ) VALUES (
       $1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::int,$6,$7,$8,
       $9,$10::timestamptz,$11,$12::uuid,$13::"salary_advances_status_enum"
     ) ON CONFLICT ("id") DO NOTHING`,
    [
      input.id, input.gymId, input.branchId, input.staffId, input.amountMinor,
      input.currency ?? 'INR', input.reason ?? null, input.notes ?? null,
      input.paymentMode ?? null, input.disbursedAt ?? null, input.referenceCode ?? null,
      input.recordedByUserId ?? null, input.status ?? SalaryAdvanceStatus.DISBURSED,
    ],
  );
  return input.id;
}
