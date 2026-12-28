// RESPONSIBILITY: Deterministic safe fixtures for staff-directory unit & contract specs (Gate 8).
// FLOW: Unit specs -> import immutable seeds (zero real PII).

import { UserRole } from '@/core/constants/auth.roles.constants';

import type {
  StaffAttendanceRawRow,
  StaffRawRow,
} from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-types/manager-staff-directory.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

export const SEED_GYM_ID = '11111111-1111-4111-8111-111111111111';
export const SEED_BRANCH_ID = '22222222-2222-4222-8222-222222222222';
export const SEED_REQUEST_ID = '33333333-3333-4333-8333-333333333333';
export const SEED_IDEMPOTENCY_KEY = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
export const SEED_STAFF_ID = '66666666-6666-4666-8666-666666666666';

export const SEED_MANAGER_ACTOR: AuthenticatedActor = {
  userId: '44444444-4444-4444-8444-444444444444',
  role: UserRole.MANAGER,
  deviceSessionId: '55555555-5555-4555-8555-555555555555',
  permVersion: 1,
};

export const SEED_STAFF_ROW: StaffRawRow = {
  id: SEED_STAFF_ID,
  full_name: 'Vikram Trainer',
  email: 'vikram@example.com',
  phone: '9876543210',
  role_code: 'TRAINER',
  salary_minor: 2500000,
  branch_name: 'Main Branch',
  gender: 'MALE',
  address: 'Sector 18',
  department: 'Fitness',
  bank_name: 'HDFC',
  ifsc_code: 'HDFC0000123',
  emergency_contact_name: 'Asha',
  emergency_contact_phone: '9123456789',
  certifications: ['CPT'],
  salary_type: 'MONTHLY',
  payment_cycle: 'Monthly',
  status: 'ACTIVE',
  joined_date: '2025-04-01',
  created_at: new Date('2025-04-01T00:00:00.000Z'),
  current_due_minor: 500000,
  advance_minor: 200000,
  has_aadhaar: true,
  has_pan: true,
  has_bank_account: true,
  has_upi_id: false,
};

export const SEED_ATTENDANCE_ROWS: StaffAttendanceRawRow[] = [
  { attendance_date: '2026-12-01', check_in_at: '2026-12-01T04:00:00.000Z', check_out_at: '2026-12-01T12:00:00.000Z', status: 'PRESENT' },
];
