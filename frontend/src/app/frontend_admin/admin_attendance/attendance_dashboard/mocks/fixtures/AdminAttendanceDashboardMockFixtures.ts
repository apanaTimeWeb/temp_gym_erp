// DATA FLOW: seed fixtures → module-owned in-memory mock state → MSW handlers/tests → feature query result (admin_attendance/attendance_dashboard/mocks/fixtures/AdminAttendanceDashboardMockFixtures.ts)
import { ATTENDANCE_STATUS_VALUES } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/constants/AdminAttendanceDashboardConstants';
// RESPONSIBILITY: Owns module-specific MSW fixture data for the Admin attendance feature.
import type { AdminAttendanceSummary } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/types/AdminAttendanceDashboardTypes';

// RESPONSIBILITY: Owns module-specific MSW fixture data for the Admin attendance feature.

export const MOCK_ADMIN_ATTENDANCE_SUMMARY: AdminAttendanceSummary = {
  todayTotal: 1250,
  todayPresent: 1100,
  todayLate: 150,
  weeklyAverage: 1150,
  peakHour: '18:00',
  trendVsLastWeek: 5.2,
  uniqueMembersThisMonth: 8500,
};

import type { AdminAttendanceRecord, AdminAttendanceTrendPoint } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/types/AdminAttendanceDashboardTypes';

export const MOCK_ADMIN_ATTENDANCE_RECORDS = [
  {
    id: 'd67245cf-68c9-42ec-a557-2fd38e7ebdcc', memberId: '660bf9a5-cb2b-4245-b4d5-958abcdd3e8d', memberName: 'Rahul Sharma', memberPhone: '9876543210',
    branchId: '11111111-1111-4111-8111-111111111101', branchName: 'Andheri East', checkInTime: '2026-10-06T06:30:00Z',
    checkOutTime: '2026-10-06T08:00:00Z', date: '2026-10-06', status: ATTENDANCE_STATUS_VALUES.PRESENT, planName: 'Annual Pro',
    sessionType: 'General'
  },
  {
    id: '4c126573-f649-47f7-8d00-80c92caacbab', memberId: '6cc780ba-3248-4071-b98a-9e15abd4d129', memberName: 'Priya Singh', memberPhone: '9876543211',
    branchId: '11111111-1111-4111-8111-111111111101', branchName: 'Andheri East', checkInTime: '2026-10-06T07:15:00Z',
    checkOutTime: '2026-10-06T08:45:00Z', date: '2026-10-06', status: ATTENDANCE_STATUS_VALUES.PRESENT, planName: 'Gold Plan',
    sessionType: 'PT', trainerId: 't1', trainerName: 'Vikram'
  },
  {
    id: 'd82f6011-a103-4d2f-99d1-f8a0acd9b32a', memberId: 'a1a4b09e-ac20-4c46-8cd5-88235afc93a8', memberName: 'Amit Patel', memberPhone: '9876543212',
    branchId: '11111111-1111-4111-8111-111111111102', branchName: 'Bandra West', checkInTime: '2026-10-06T18:00:00Z',
    checkOutTime: null, date: '2026-10-06', status: ATTENDANCE_STATUS_VALUES.PRESENT, planName: 'Monthly Flex',
    sessionType: 'General'
  },
  {
    id: '5488f5e2-1691-4466-8f0d-da2d1649f92b', memberId: 'ee28286e-5ebc-4506-87d2-361c75ef2d91', memberName: 'Sneha Joshi', memberPhone: '9876543213',
    branchId: '11111111-1111-4111-8111-111111111101', branchName: 'Andheri East', checkInTime: '2026-10-05T09:30:00Z',
    checkOutTime: '2026-10-05T10:30:00Z', date: '2026-10-05', status: ATTENDANCE_STATUS_VALUES.LATE, planName: 'Silver Plan',
    sessionType: 'Class'
  },
  {
    id: '3694aec4-3f5a-465d-930f-4bb2a881a6de', memberId: '1c3a9323-d638-4ece-928b-f312ad01873b', memberName: 'Kiran Kumar', memberPhone: '9876543214',
    branchId: '11111111-1111-4111-8111-111111111103', branchName: 'Powai', checkInTime: '2026-10-04T05:45:00Z',
    checkOutTime: '2026-10-04T07:00:00Z', date: '2026-10-04', status: ATTENDANCE_STATUS_VALUES.PRESENT, planName: 'Annual Pro',
    sessionType: 'General'
  }
];

export const MOCK_ADMIN_ATTENDANCE_TREND: AdminAttendanceTrendPoint[] = [
  { date: '2026-10-09', count: 1100 },
  { date: '2026-10-10', count: 1150 },
  { date: '2026-10-11', count: 1180 },
  { date: '2026-10-12', count: 1200 },
  { date: '2026-10-13', count: 1250 },
  { date: '2026-10-14', count: 1050 },
  { date: '2026-10-15', count: 1250 },
];


// --- From AdminDashboardMockData.ts ---

export const MOCK_ADMIN_ATTENDANCE_RECORDS_EXPANDED: AdminAttendanceRecord[] = [
  ...MOCK_ADMIN_ATTENDANCE_RECORDS,
  ...Array.from({ length: 16 }, (_, index) => {
    // IDs continue after the five base records to keep fixture identity unique.
    const n = index + MOCK_ADMIN_ATTENDANCE_RECORDS.length + 1;
    return {
      id: `a${n}`,
      memberId: `m${n}`,
      memberName: ['Neha Kapoor', 'Vikram Patel', 'Sana Khan', 'Arjun Nair'][index % 4]!,
      memberPhone: `987654${(3210 + n).toString().slice(-4)}`,
      branchId: ['b1', 'b2', 'b3', 'b4'][index % 4]!,
      branchName: ['Andheri East', 'Bandra West', 'Powai', 'Thane'][index % 4]!,
      checkInTime: `2026-10-${String(Math.max(1, 6 - (index % 5))).padStart(2, '0')}T${String(6 + (index % 8)).padStart(2, '0')}:15:00Z`,
      checkOutTime: index % 3 === 0 ? null : `2026-10-${String(Math.max(1, 6 - (index % 5))).padStart(2, '0')}T${String(7 + (index % 8)).padStart(2, '0')}:30:00Z`,
      date: `2026-10-${String(Math.max(1, 6 - (index % 5))).padStart(2, '0')}`,
      status: ['present', 'late', 'absent'][index % 3] as AdminAttendanceRecord['status'],
      planName: ['Annual Pro', 'Quarterly Classic', 'Monthly Basic'][index % 3]!,
      sessionType: index % 3 === 0 ? 'PT' : 'General',
      trainerName: index % 3 === 0 ? ['Amit Kumar', 'Priya Singh'][index % 2]! : undefined,
    };
  }),
] as AdminAttendanceRecord[];
