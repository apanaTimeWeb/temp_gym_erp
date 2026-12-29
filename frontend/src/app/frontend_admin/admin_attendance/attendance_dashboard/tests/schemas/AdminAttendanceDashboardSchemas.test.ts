// RESPONSIBILITY: Defines regression tests for AdminAttendanceDashboardSchemas.test; it verifies the owning module's behavior and does not implement production runtime behavior.
// DATA FLOW: test setup and controlled fixtures → owning module under test → assertions and cleanup (admin_attendance/attendance_dashboard/tests/schemas/AdminAttendanceDashboardSchemas.test.ts)

import { describe, expect, it } from 'vitest';
import {
  adminAttendanceRecordSchema,
  dateRangeFilterSchema,
  staffAttendanceFormSchema,
  staffAttendanceRecordSchema,
} from '@/app/frontend_admin/admin_attendance/attendance_dashboard/schemas/AdminAttendanceDashboardSchemas';

const validRecord = {
  id: 'd67245cf-68c9-42ec-a557-2fd38e7ebdcc',
  memberId: '660bf9a5-cb2b-4245-b4d5-958abcdd3e8d',
  memberName: 'Example Member',
  memberPhone: '••••••3210',
  branchId: '11111111-1111-4111-8111-111111111101',
  branchName: 'Example Branch',
  checkInTime: '2026-10-06T06:30:00Z',
  checkOutTime: '2026-10-06T08:00:00Z',
  date: '2026-10-06',
  status: 'PRESENT',
  planName: 'Standard',
};

describe('AdminAttendanceSchemas', () => {
  it('accepts SCREAMING_SNAKE_CASE statuses and nullable ISO timestamps', () => {
    expect(adminAttendanceRecordSchema.safeParse(validRecord).success).toBe(true);
    expect(adminAttendanceRecordSchema.safeParse({ ...validRecord, status: 'ABSENT', checkInTime: null, checkOutTime: null }).success).toBe(true);
    expect(adminAttendanceRecordSchema.safeParse({ ...validRecord, sessionType: 'GENERAL', checkInMethod: 'BIOMETRIC' }).success).toBe(true);
  });

  it('rejects lowercase legacy statuses and display-only timestamp text at the API boundary', () => {
    expect(adminAttendanceRecordSchema.safeParse({ ...validRecord, status: 'present' }).success).toBe(false);
    expect(dateRangeFilterSchema.safeParse('today').success).toBe(false);
    expect(dateRangeFilterSchema.safeParse('TODAY').success).toBe(true);
    expect(adminAttendanceRecordSchema.safeParse({ ...validRecord, checkInTime: '9:00 AM' }).success).toBe(false);
    expect(adminAttendanceRecordSchema.safeParse({ ...validRecord, checkInTime: 'tomorrow sometime' }).success).toBe(false);
  });

  it('enforces canonical SCREAMING_SNAKE_CASE enums for staff records and manual form', () => {
    expect(staffAttendanceRecordSchema.safeParse({
      id: '9e1decc9-8282-40df-be2f-84605f34761e',
      staffId: 'e15f94aa-9e60-4630-89a0-e14512e5cedd',
      name: 'Rohit Mehta',
      role: 'MANAGER',
      branchName: 'Andheri East',
      shift: 'MORNING',
      checkInTime: '06:00 AM',
      checkOutTime: null,
      duration: 'In Progress',
      status: 'PRESENT',
      date: '2026-11-14',
    }).success).toBe(true);

    expect(staffAttendanceFormSchema.safeParse({
      name: 'Rohit Mehta',
      role: 'Manager',
      branchName: 'Andheri East',
      shift: 'MORNING',
      date: '2026-11-14',
      status: 'PRESENT',
      checkInTime: '06:00 AM',
    }).success).toBe(false);

    expect(staffAttendanceFormSchema.safeParse({
      name: 'Karan Mehra',
      role: 'MAINTENANCE',
      branchName: 'Thane',
      shift: 'MORNING',
      date: '2026-11-14',
      status: 'ON_LEAVE',
      checkInTime: '',
    }).success).toBe(true);
  });
});
