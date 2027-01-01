// RESPONSIBILITY: Repeat-safe test/disposable-PG seed helper for TENANT_DB.payouts (Rules 109, 118).
// FLOW: Disposable PG verifier -> seedPayoutFixture().

import { PayoutStatus } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-repositories/payout.entity';

import type { EntityManager } from 'typeorm';

export interface SeedPayoutInput {
  readonly id: string;
  readonly gymId: string;
  readonly branchId: string;
  readonly recipientName: string;
  readonly periodMonth?: string | null;
  readonly amountMinor: number;
  readonly grossRevenueMinor?: string;
  readonly staffPayrollMinor?: string;
  readonly operationalExpensesMinor?: string;
  readonly platformFeeMinor?: string;
  readonly netProfitMinor?: string;
  readonly currency?: string;
  readonly status?: PayoutStatus;
  readonly referenceCode?: string | null;
  readonly paidAt?: string | null;
  readonly approvedByUserId?: string | null;
  readonly approvedAt?: string | null;
  readonly rejectionReason?: string | null;
}

/** Inserts or keeps existing payout row idempotently by primary key `id`. */
export async function seedPayoutFixture(manager: EntityManager, input: SeedPayoutInput): Promise<string> {
  await manager.query(
    `INSERT INTO "payouts" (
       "id","gym_id","branch_id","recipient_name","period_month","amount_minor",
       "gross_revenue_minor","staff_payroll_minor","operational_expenses_minor","platform_fee_minor","net_profit_minor",
       "currency","status","reference_code","paid_at","approved_by_user_id","approved_at","rejection_reason"
     ) VALUES (
       $1::uuid,$2::uuid,$3::uuid,$4,$5,$6::int,
       $7::bigint,$8::bigint,$9::bigint,$10::bigint,$11::bigint,
       $12,$13::"payouts_status_enum",$14,$15::timestamptz,$16::uuid,$17::timestamptz,$18
     ) ON CONFLICT ("id") DO NOTHING`,
    [
      input.id, input.gymId, input.branchId, input.recipientName, input.periodMonth ?? null, input.amountMinor,
      input.grossRevenueMinor ?? '0', input.staffPayrollMinor ?? '0', input.operationalExpensesMinor ?? '0',
      input.platformFeeMinor ?? '0', input.netProfitMinor ?? '0',
      input.currency ?? 'INR', input.status ?? PayoutStatus.PENDING, input.referenceCode ?? null,
      input.paidAt ?? null, input.approvedByUserId ?? null, input.approvedAt ?? null, input.rejectionReason ?? null,
    ],
  );
  return input.id;
}
