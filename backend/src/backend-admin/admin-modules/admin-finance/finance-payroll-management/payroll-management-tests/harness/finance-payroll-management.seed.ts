// RESPONSIBILITY: Repeat-safe test/disposable-PG seed helper for TENANT_DB.payrolls (Rules 109, 118).
// FLOW: Disposable PG verifier -> seedPayrollFixture().

import {
  PayrollPaymentMode,
  PayrollStatus,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-repositories/payroll.entity';

import type { EntityManager } from 'typeorm';

export interface SeedPayrollInput {
  readonly id: string;
  readonly gymId: string;
  readonly branchId: string;
  readonly staffId: string;
  readonly periodMonth: string;
  readonly totalMinor: number;
  readonly paidMinor?: number;
  readonly currency?: string;
  readonly status?: PayrollStatus;
  readonly paidAt?: string | null;
  readonly paymentMode?: PayrollPaymentMode | null;
  readonly notes?: string | null;
  readonly referenceCode?: string | null;
}

/** Inserts or keeps existing payroll row idempotently by primary key `id`. */
export async function seedPayrollFixture(manager: EntityManager, input: SeedPayrollInput): Promise<string> {
  const paidMinor = input.paidMinor ?? 0;
  const pendingMinor = input.totalMinor - paidMinor;
  const status = input.status ?? (pendingMinor === 0 ? PayrollStatus.PAID : paidMinor > 0 ? PayrollStatus.PARTIAL : PayrollStatus.PENDING);
  await manager.query(
    `INSERT INTO "payrolls" (
       "id","gym_id","branch_id","staff_id","period_month","total_minor","paid_minor","pending_minor",
       "currency","status","paid_at","payment_mode","notes","reference_code"
     ) VALUES (
       $1::uuid,$2::uuid,$3::uuid,$4::uuid,$5,$6::int,$7::int,$8::int,
       $9,$10::"payrolls_status_enum",$11::timestamptz,$12,$13,$14
     ) ON CONFLICT ("id") DO NOTHING`,
    [
      input.id, input.gymId, input.branchId, input.staffId, input.periodMonth,
      input.totalMinor, paidMinor, pendingMinor, input.currency ?? 'INR', status,
      input.paidAt ?? null, input.paymentMode ?? null, input.notes ?? null, input.referenceCode ?? null,
    ],
  );
  return input.id;
}
