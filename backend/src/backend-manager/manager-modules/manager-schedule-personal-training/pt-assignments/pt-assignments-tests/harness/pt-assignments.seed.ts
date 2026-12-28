// RESPONSIBILITY: Deterministic seed builders for pt-assignments isolated test harness (Rule 0G-B, Gate 8).
// FLOW: Test harness & unit specs -> buildSeededPtAssignmentRow() / buildSeededPtPackageEntity() / buildSeededPtAssignmentEntity().

import {
  PtAssignmentEntity,
  PtAssignmentStatus,
  PtPaymentStatus,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-repositories/pt-assignment.entity';
import { PtPackageEntity } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-repositories/pt-package.entity';

import type { PtAssignmentJoinedRow } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-types/manager-pt-assignments.types';

export const HARNESS_GYM_ID = '11111111-1111-4111-8111-000000000001';
export const HARNESS_BRANCH_ID = '22222222-2222-4222-8222-000000000002';
export const HARNESS_ACTOR_ID = '33333333-3333-4333-8333-000000000003';
export const HARNESS_MEMBER_ID = '44444444-4444-4444-8444-000000000004';
export const HARNESS_TRAINER_ID = '55555555-5555-4555-8555-000000000005';
export const HARNESS_PACKAGE_ID = '66666666-6666-4666-8666-000000000006';
export const HARNESS_ASSIGNMENT_ID = '77777777-7777-4777-8777-000000000007';
export const HARNESS_REQUEST_ID = '88888888-8888-4888-8888-000000000008';

export function buildSeededPtPackageEntity(overrides: Partial<PtPackageEntity> = {}): PtPackageEntity {
  const pkg = new PtPackageEntity();
  pkg.id = HARNESS_PACKAGE_ID;
  pkg.gymId = HARNESS_GYM_ID;
  pkg.branchId = HARNESS_BRANCH_ID;
  pkg.name = '12 Session Transformation';
  pkg.description = 'Strength + conditioning';
  pkg.sessionCount = 12;
  pkg.priceMinor = 1200000;
  pkg.currency = 'INR';
  pkg.validityDays = 30;
  Object.assign(pkg, overrides);
  return pkg;
}

export function buildSeededPtAssignmentRow(overrides: Partial<PtAssignmentJoinedRow> = {}): PtAssignmentJoinedRow {
  return {
    id: HARNESS_ASSIGNMENT_ID,
    gym_id: HARNESS_GYM_ID,
    branch_id: HARNESS_BRANCH_ID,
    member_id: HARNESS_MEMBER_ID,
    member_name: 'Arjun Sharma',
    trainer_staff_id: HARNESS_TRAINER_ID,
    trainer_name: 'Rohan Coach',
    package_id: HARNESS_PACKAGE_ID,
    package_name: '12 Session Transformation',
    total_sessions: 12,
    completed_sessions: 2,
    remaining_sessions: 10,
    start_date: '2026-12-01',
    end_date: '2026-12-31',
    next_session_date: null,
    payment_status: PtPaymentStatus.PENDING,
    amount_paid_minor: 0,
    price_minor: 1200000,
    currency: 'INR',
    status: PtAssignmentStatus.ACTIVE,
    created_at: new Date('2026-12-01T10:00:00.000Z'),
    ...overrides,
  };
}

export function buildSeededPtAssignmentEntity(overrides: Partial<PtAssignmentEntity> = {}): PtAssignmentEntity {
  const entity = new PtAssignmentEntity();
  entity.id = HARNESS_ASSIGNMENT_ID;
  entity.gymId = HARNESS_GYM_ID;
  entity.branchId = HARNESS_BRANCH_ID;
  entity.memberId = HARNESS_MEMBER_ID;
  entity.trainerStaffId = HARNESS_TRAINER_ID;
  entity.packageId = HARNESS_PACKAGE_ID;
  entity.totalSessions = 12;
  entity.completedSessions = 11;
  entity.remainingSessions = 1;
  entity.startDate = '2026-12-01';
  entity.endDate = '2026-12-31';
  entity.nextSessionDate = null;
  entity.paymentStatus = PtPaymentStatus.PAID;
  entity.amountPaidMinor = 1200000;
  entity.priceMinor = 1200000;
  entity.currency = 'INR';
  entity.status = PtAssignmentStatus.ACTIVE;
  Object.assign(entity, overrides);
  return entity;
}
