// RESPONSIBILITY: Test/MSW-only seed fixtures for Admin Staff & Manager attendance (zero runtime import in production code).
// DATA FLOW: MSW handlers & Vitest suites → AdminAttendanceDashboardStaffMockFixtures.ts.

import type {
  StaffAttendanceRecord,
  StaffReferenceOption,
} from '@/app/frontend_admin/admin_attendance/attendance_dashboard/types/AdminAttendanceStaffManagerTypes';

export const MOCK_STAFF_REFERENCE_OPTIONS: StaffReferenceOption[] = [
  { id: 'staff-1', name: 'Rohit Mehta', role: 'Manager', branchName: 'Andheri East', shift: 'Morning (06:00 - 15:00)' },
  { id: 'staff-2', name: 'Sahil Joshi', role: 'Manager', branchName: 'Bandra West', shift: 'Morning (06:00 - 15:00)' },
  { id: 'staff-3', name: 'Dev Malhotra', role: 'Manager', branchName: 'Powai', shift: 'Morning (06:00 - 15:00)' },
  { id: 'staff-4', name: 'Ananya Deshmukh', role: 'Manager', branchName: 'Thane', shift: 'General (09:00 - 18:00)' },
  { id: 'staff-5', name: 'Priya Shah', role: 'Senior Trainer', branchName: 'Andheri East', shift: 'Evening (14:00 - 23:00)' },
  { id: 'staff-6', name: 'Maya Singh', role: 'Trainer', branchName: 'Bandra West', shift: 'Evening (14:00 - 23:00)' },
  { id: 'staff-7', name: 'Vikas Singh', role: 'Trainer', branchName: 'Powai', shift: 'General (09:00 - 18:00)' },
  { id: 'staff-8', name: 'Siddharth Roy', role: 'Trainer', branchName: 'Thane', shift: 'Morning (06:00 - 15:00)' },
  { id: 'staff-9', name: 'Aman Khan', role: 'Front Desk', branchName: 'Andheri East', shift: 'Morning (06:00 - 15:00)' },
  { id: 'staff-10', name: 'Karan Mehra', role: 'Maintenance', branchName: 'Thane', shift: 'Morning (06:00 - 15:00)' },
];

export const MOCK_STAFF_ATTENDANCE_RECORDS: StaffAttendanceRecord[] = [
  { id: 'sa-01', staffId: 'staff-1', name: 'Rohit Mehta', role: 'Manager', branchName: 'Andheri East', shift: 'Morning (06:00 - 15:00)', checkInTime: '05:55 AM', checkOutTime: '03:10 PM', duration: '9h 15m', status: 'present', date: '2026-11-14' },
  { id: 'sa-02', staffId: 'staff-2', name: 'Sahil Joshi', role: 'Manager', branchName: 'Bandra West', shift: 'Morning (06:00 - 15:00)', checkInTime: '06:05 AM', checkOutTime: '03:00 PM', duration: '8h 55m', status: 'present', date: '2026-11-14' },
  { id: 'sa-03', staffId: 'staff-3', name: 'Dev Malhotra', role: 'Manager', branchName: 'Powai', shift: 'Morning (06:00 - 15:00)', checkInTime: '06:20 AM', checkOutTime: null, duration: 'In Progress', status: 'late', date: '2026-11-14', adminNotes: 'Biometric sync delayed' },
  { id: 'sa-04', staffId: 'staff-5', name: 'Priya Shah', role: 'Senior Trainer', branchName: 'Andheri East', shift: 'Evening (14:00 - 23:00)', checkInTime: '01:50 PM', checkOutTime: '10:30 PM', duration: '8h 40m', status: 'present', date: '2026-11-14' },
  { id: 'sa-05', staffId: 'staff-6', name: 'Maya Singh', role: 'Trainer', branchName: 'Bandra West', shift: 'Evening (14:00 - 23:00)', checkInTime: '02:00 PM', checkOutTime: '10:00 PM', duration: '8h 00m', status: 'present', date: '2026-11-14' },
  { id: 'sa-06', staffId: 'staff-9', name: 'Aman Khan', role: 'Front Desk', branchName: 'Andheri East', shift: 'Morning (06:00 - 15:00)', checkInTime: '06:00 AM', checkOutTime: '02:30 PM', duration: '8h 30m', status: 'present', date: '2026-11-14' },
  { id: 'sa-07', staffId: 'staff-7', name: 'Vikas Singh', role: 'Trainer', branchName: 'Powai', shift: 'General (09:00 - 18:00)', checkInTime: '09:05 AM', checkOutTime: '06:15 PM', duration: '9h 10m', status: 'present', date: '2026-11-14' },
  { id: 'sa-08', staffId: 'staff-10', name: 'Karan Mehra', role: 'Maintenance', branchName: 'Thane', shift: 'Morning (06:00 - 15:00)', checkInTime: '—', checkOutTime: null, duration: '—', status: 'on-leave', date: '2026-11-14', adminNotes: 'Approved sick leave' },
];
