// RESPONSIBILITY: Deterministic minor-unit fixtures for payroll-and-ledger unit & contract specs (Gate 8).
// FLOW: Unit specs -> import immutable seeds.

import { UserRole } from '@/core/constants/auth.roles.constants';

import type {
  HrSummaryWire,
  LedgerRawRow,
  PayrollRawRow,
  StaffBasicRow,
} from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-types/manager-payroll-and-ledger.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

export const SEED_GYM_ID = '11111111-1111-4111-8111-111111111111';
export const SEED_BRANCH_ID = '22222222-2222-4222-8222-222222222222';
export const SEED_REQUEST_ID = '33333333-3333-4333-8333-333333333333';
export const SEED_IDEMPOTENCY_KEY = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
export const SEED_STAFF_ID = '66666666-6666-4666-8666-666666666666';
export const SEED_PAYROLL_ID = '77777777-7777-4777-8777-777777777777';

export const SEED_MANAGER_ACTOR: AuthenticatedActor = {
  userId: '44444444-4444-4444-8444-444444444444',
  role: UserRole.MANAGER,
  deviceSessionId: '55555555-5555-4555-8555-555555555555',
  permVersion: 1,
};

export const SEED_STAFF_ROW: StaffBasicRow = {
  id: SEED_STAFF_ID,
  full_name: 'Vikram Trainer',
  role_code: 'TRAINER',
  salary_minor: 2500000,
  currency: 'INR',
  status: 'ACTIVE',
};

export const SEED_PAYROLL_ROW: PayrollRawRow = {
  id: SEED_PAYROLL_ID,
  staff_id: SEED_STAFF_ID,
  period_month: '2026-12',
  total_minor: 2500000,
  paid_minor: 1000000,
  pending_minor: 1500000,
  currency: 'INR',
  status: 'PARTIAL',
  paid_at: new Date('2026-12-05T10:00:00.000Z'),
  payment_mode: 'BANK_TRANSFER',
  notes: 'Half paid',
  staff_name: 'Vikram Trainer',
  staff_role: 'TRAINER',
};

export const SEED_LEDGER_ROWS: LedgerRawRow[] = [
  { id: 'l-1', staff_id: SEED_STAFF_ID, created_at: '2026-12-01T00:00:00.000Z', entry_type: 'SALARY_GENERATED', direction: 'CREDIT', amount_minor: '2500000', reference_id: SEED_PAYROLL_ID, payment_method: null, narration: 'Dec payroll' },
  { id: 'l-2', staff_id: SEED_STAFF_ID, created_at: '2026-12-05T00:00:00.000Z', entry_type: 'ADVANCE_GIVEN', direction: 'DEBIT', amount_minor: '500000', reference_id: 'adv-1', payment_method: 'UPI', narration: 'Advance' },
  { id: 'l-3', staff_id: SEED_STAFF_ID, created_at: '2026-12-10T00:00:00.000Z', entry_type: 'DUE_PAID', direction: 'DEBIT', amount_minor: '1000000', reference_id: 'due-1', payment_method: 'BANK_TRANSFER', narration: 'Partial settle' },
];

export const SEED_SUMMARY: HrSummaryWire = {
  totalSalaryThisMonth: 2500000,
  totalSalaryPaid: 1000000,
  totalSalaryDue: 1500000,
  totalAdvanceGiven: 500000,
  pendingPaymentsCount: 1,
  totalStaff: 1,
  activeStaff: 1,
  totalPayrollThisMonth: 1,
  paidCount: 0,
};
