// RESPONSIBILITY: Repeat-safe disposable TENANT_DB fixture seed for finance-summary verification (Rule 113).
// FLOW: Disposable PG verification script -> seedFinanceSummaryFixture(runner, ids) -> ON CONFLICT DO NOTHING.

import type { EntityManager, QueryRunner } from 'typeorm';

export interface FinanceSummarySeedIds {
  readonly gymId: string;
  readonly branchId: string;
  readonly staffId: string;
  readonly branchCode?: string;
  readonly branchName?: string;
  readonly city?: string;
}

/** Inserts idempotent branch, timezone, all 6 payment methods + pending/failed, refund, APPROVED/DRAFT expenses, and payroll rows. */
export async function seedFinanceSummaryFixture(
  db: QueryRunner | EntityManager,
  ids: FinanceSummarySeedIds,
): Promise<void> {
  const month = '2026-12';
  await db.query(
    `INSERT INTO "branches" ("id", "gym_id", "code", "name", "city")
     VALUES ($1::uuid, $2::uuid, $3, $4, $5)
     ON CONFLICT ("id") DO NOTHING`,
    [ids.branchId, ids.gymId, ids.branchCode ?? 'SUM-MAIN', ids.branchName ?? 'Summary Main Branch', ids.city ?? 'Mumbai'],
  );
  await db.query(
    `INSERT INTO "tenant_settings" ("gym_id", "setting_key", "business_timezone")
     VALUES ($1::uuid, 'general', 'Asia/Kolkata')
     ON CONFLICT DO NOTHING`,
    [ids.gymId],
  );
  await db.query(
    `INSERT INTO "staff" ("id", "gym_id", "primary_branch_id", "employee_code", "full_name", "email", "phone", "role_code", "salary_minor", "status")
     VALUES ($1::uuid, $2::uuid, $3::uuid, 'SUM-S1', 'Summary Staff', 'summary.staff@test.local', '9800000099', 'TRAINER', 30000, 'ACTIVE'::"staff_status_enum")
     ON CONFLICT ("id") DO NOTHING`,
    [ids.staffId, ids.gymId, ids.branchId],
  );
  const payments = [
    ['b1000000-0000-4000-8000-000000000001', 100000, 'UPI', 'PAID', '2026-12-10T06:00:00Z'],
    ['b1000000-0000-4000-8000-000000000002', 50000, 'CASH', 'COMPLETED', '2026-12-11T06:00:00Z'],
    ['b1000000-0000-4000-8000-000000000003', 20000, 'CARD', 'SETTLED', '2026-12-12T06:00:00Z'],
    ['b1000000-0000-4000-8000-000000000004', 15000, 'BANK_TRANSFER', 'PAID', '2026-12-13T06:00:00Z'],
    ['b1000000-0000-4000-8000-000000000005', 10000, 'CHEQUE', 'PAID', '2026-12-14T06:00:00Z'],
    ['b1000000-0000-4000-8000-000000000006', 5000, 'ONLINE_GATEWAY', 'SETTLED', '2026-12-15T06:00:00Z'],
    ['b1000000-0000-4000-8000-000000000007', 25000, 'UPI', 'PENDING', '2026-12-16T06:00:00Z'],
    ['b1000000-0000-4000-8000-000000000008', 99000, 'UPI', 'FAILED', '2026-12-17T06:00:00Z'],
  ] as const;
  for (const [id, amt, method, status, paidAt] of payments) {
    await db.query(
      `INSERT INTO "payments" ("id", "gym_id", "branch_id", "amount_minor", "currency", "method", "status", "paid_at")
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, 'INR', $5::"payments_method_enum", $6::"payments_status_enum", $7::timestamptz)
       ON CONFLICT ("id") DO NOTHING`,
      [id, ids.gymId, ids.branchId, amt, method, status, paidAt],
    );
  }
  await db.query(
    `INSERT INTO "payment_refunds" ("id", "gym_id", "branch_id", "payment_id", "amount_minor", "currency", "status", "processed_at")
     VALUES ('c1000000-0000-4000-8000-000000000001'::uuid, $1::uuid, $2::uuid, 'b1000000-0000-4000-8000-000000000001'::uuid, 20000, 'INR', 'PROCESSED'::"payment_refunds_status_enum", '2026-12-18T06:00:00Z')
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchId],
  );
  await db.query(
    `INSERT INTO "expenses" ("id", "gym_id", "branch_id", "category", "title", "amount_minor", "currency", "status", "expense_date")
     VALUES
       ('d1000000-0000-4000-8000-000000000001'::uuid, $1::uuid, $2::uuid, 'RENT', 'Lease', 50000, 'INR', 'APPROVED'::"expenses_status_enum", '2026-12-05'),
       ('d1000000-0000-4000-8000-000000000002'::uuid, $1::uuid, $2::uuid, 'UTILITIES', 'Draft Bill', 77000, 'INR', 'DRAFT'::"expenses_status_enum", '2026-12-06')
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchId],
  );
  await db.query(
    `INSERT INTO "payrolls" ("id", "gym_id", "branch_id", "staff_id", "period_month", "total_minor", "paid_minor", "pending_minor", "currency", "status")
     VALUES ('e1000000-0000-4000-8000-000000000001'::uuid, $1::uuid, $2::uuid, $3::uuid, $4, 30000, 30000, 0, 'INR', 'PAID'::"payrolls_status_enum")
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymId, ids.branchId, ids.staffId, month],
  );
}
