// RESPONSIBILITY: Deterministic seed builders for attendance-tracking unit tests & harness (Gate 8).
import type {
  LockedAttendanceRow,
  RawAttendanceRow,
  RawMemberSnapshotRow,
  RawStaffSnapshotRow,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-types/manager-attendance-tracking.types';

export const HARNESS_GYM_ID = '11111111-1111-4111-8111-111111111111';
export const HARNESS_BRANCH_ID = '22222222-2222-4222-8222-222222222222';
export const HARNESS_ACTOR_ID = '33333333-3333-4333-8333-333333333333';
export const HARNESS_MEMBER_ID = '44444444-4444-4444-8444-444444444444';
export const HARNESS_RECORD_ID = '55555555-5555-4555-8555-555555555555';
export const HARNESS_REQUEST_ID = '66666666-6666-4666-8666-666666666666';

export function buildSeededAttendanceRow(overrides: Partial<RawAttendanceRow> = {}): RawAttendanceRow {
  return {
    id: HARNESS_RECORD_ID, subject_type: 'MEMBER', subject_id: HARNESS_MEMBER_ID,
    attendance_date: '2026-12-26', status: 'PRESENT',
    check_in_at: '2026-12-26T03:30:00.000Z', check_out_at: null,
    session_type: 'GENERAL', check_in_method: 'MANUAL',
    trainer_id: null, trainer_name: null, member_name: 'Amit Sharma', staff_name: null,
    ...overrides,
  };
}

export function buildSeededLockedRow(overrides: Partial<LockedAttendanceRow> = {}): LockedAttendanceRow {
  return {
    id: HARNESS_RECORD_ID, branch_id: HARNESS_BRANCH_ID, subject_type: 'MEMBER',
    subject_id: HARNESS_MEMBER_ID, attendance_date: '2026-12-26', status: 'PRESENT',
    check_in_at: '2026-12-26T03:30:00.000Z', check_out_at: null,
    ...overrides,
  };
}

export const buildSeededMemberRow = (): RawMemberSnapshotRow => ({
  id: HARNESS_MEMBER_ID, full_name: 'Amit Sharma', phone: '9876543210',
  status: 'ACTIVE', plan_name: 'Gold Annual', joined_date: '2026-01-15',
});

export const buildSeededStaffRow = (): RawStaffSnapshotRow => ({
  id: '77777777-7777-4777-8777-777777777777', full_name: 'Priya Singh',
  role_code: 'TRAINER', designation: 'Senior Trainer', phone: '9811122233', status: 'ON_LEAVE',
});
