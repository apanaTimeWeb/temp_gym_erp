// RESPONSIBILITY: Repeat-safe test/disposable-PG seed helper for TENANT_DB.staff_dues (Rules 109, 118).
// FLOW: Disposable PG verifier -> seedStaffDueFixture().

import {
  StaffDuePaymentMode,
  StaffDueStatus,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-repositories/staff-due.entity';

import type { EntityManager } from 'typeorm';

export interface SeedStaffDueInput {
  readonly id: string;
  readonly gymId: string;
  readonly branchId: string;
  readonly staffId: string;
  readonly dueMinor: number;
  readonly settledMinor?: number;
  readonly currency?: string;
  readonly status?: StaffDueStatus;
  readonly notes?: string | null;
  readonly paymentMode?: StaffDuePaymentMode | null;
  readonly lastPaidAt?: string | null;
  readonly referenceCode?: string | null;
  readonly recordedByUserId?: string | null;
  readonly createdAt?: string;
}

/** Inserts or keeps existing staff due row idempotently by primary key `id`. */
export async function seedStaffDueFixture(manager: EntityManager, input: SeedStaffDueInput): Promise<string> {
  await manager.query(
    `INSERT INTO "staff_dues" (
       "id","gym_id","branch_id","staff_id","due_minor","settled_minor","currency","status",
       "notes","payment_mode","last_paid_at","reference_code","recorded_by_user_id","created_at"
     ) VALUES (
       $1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::int,$6::int,$7,$8::"staff_dues_status_enum",
       $9,$10,$11::timestamptz,$12,$13::uuid,COALESCE($14::timestamptz, now())
     ) ON CONFLICT ("id") DO NOTHING`,
    [
      input.id, input.gymId, input.branchId, input.staffId, input.dueMinor,
      input.settledMinor ?? 0, input.currency ?? 'INR', input.status ?? StaffDueStatus.OPEN,
      input.notes ?? null, input.paymentMode ?? null, input.lastPaidAt ?? null,
      input.referenceCode ?? null, input.recordedByUserId ?? null, input.createdAt ?? null,
    ],
  );
  return input.id;
}
