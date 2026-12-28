// RESPONSIBILITY: Idempotent standalone seed fixture helper for earnings-overview-and-ledger local harness verification (Rules 0G-B, 55, 109).
// FLOW: Harness / disposable local PG -> idempotent upsert into TENANT_DB.payrolls (minor units).

import type { EntityManager } from 'typeorm';

export interface SeedTrainerPayrollInput {
  gymId: string;
  branchId: string;
  staffId: string;
  periodMonth: string;
  totalMinor: number;
  currency: string;
}

/** Inserts a sample paid payroll row idempotently inside a caller-owned transaction. */
export async function seedTrainerPayrollSample(manager: EntityManager, input: SeedTrainerPayrollInput): Promise<void> {
  await manager.query(
    `INSERT INTO "payrolls" (
       "gym_id", "branch_id", "staff_id", "period_month",
       "total_minor", "paid_minor", "pending_minor", "currency", "status", "paid_at"
     )
     SELECT $1::uuid, $2::uuid, $3::uuid, $4, $5::int, $5::int, 0, $6, 'PAID'::payrolls_status_enum, now()
     WHERE NOT EXISTS (
       SELECT 1 FROM "payrolls"
       WHERE "gym_id" = $1::uuid AND "staff_id" = $3::uuid AND "period_month" = $4 AND "deleted_at" IS NULL
     )`,
    [input.gymId, input.branchId, input.staffId, input.periodMonth, input.totalMinor, input.currency],
  );
}
