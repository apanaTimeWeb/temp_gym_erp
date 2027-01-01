// RESPONSIBILITY: Test/MSW-only seed fixtures for Admin Staff & Manager attendance (zero runtime import in production code).
// DATA FLOW: MSW handlers & Vitest suites → AdminAttendanceDashboardStaffMockFixtures.ts.

import type {
  StaffAttendanceRecord,
  StaffReferenceOption,
} from '@/app/frontend_admin/admin_attendance/attendance_dashboard/types/AdminAttendanceStaffManagerTypes';

export const MOCK_STAFF_REFERENCE_OPTIONS: StaffReferenceOption[] = [
  { id: 'e15f94aa-9e60-4630-89a0-e14512e5cedd', name: 'Rohit Mehta', role: 'MANAGER', branchName: 'Andheri East', shift: 'MORNING' },
  { id: 'f46cc299-13f0-46ed-a6c2-a42e8bbd6287', name: 'Sahil Joshi', role: 'MANAGER', branchName: 'Bandra West', shift: 'MORNING' },
  { id: '5fe56d45-4479-425e-8fc8-2e490ade0197', name: 'Dev Malhotra', role: 'MANAGER', branchName: 'Powai', shift: 'MORNING' },
  { id: 'ecd7dbc4-3458-449d-a8d6-b93e6c404063', name: 'Ananya Deshmukh', role: 'MANAGER', branchName: 'Thane', shift: 'GENERAL' },
  { id: '2a61c86c-b482-4198-abf9-37b0a70bbed9', name: 'Priya Shah', role: 'SENIOR_TRAINER', branchName: 'Andheri East', shift: 'EVENING' },
  { id: '1e6044bf-0e1f-4270-969d-4102c201e6c7', name: 'Maya Singh', role: 'TRAINER', branchName: 'Bandra West', shift: 'EVENING' },
  { id: '6176feeb-b77e-462e-8d1e-562320c67375', name: 'Vikas Singh', role: 'TRAINER', branchName: 'Powai', shift: 'GENERAL' },
  { id: 'd99a4160-398d-481e-a2f6-1b53eb510f5a', name: 'Siddharth Roy', role: 'TRAINER', branchName: 'Thane', shift: 'MORNING' },
  { id: 'cd892d9b-a5d4-42a6-823d-171ddae4d93a', name: 'Aman Khan', role: 'FRONT_DESK', branchName: 'Andheri East', shift: 'MORNING' },
  { id: 'd1c1a20a-dbdb-4ee0-bee2-c512ee73e5df', name: 'Karan Mehra', role: 'MAINTENANCE', branchName: 'Thane', shift: 'MORNING' },
];

export const MOCK_STAFF_ATTENDANCE_RECORDS: StaffAttendanceRecord[] = [
  { id: '9e1decc9-8282-40df-be2f-84605f34761e', staffId: 'e15f94aa-9e60-4630-89a0-e14512e5cedd', name: 'Rohit Mehta', role: 'MANAGER', branchName: 'Andheri East', shift: 'MORNING', checkInTime: '05:55 AM', checkOutTime: '03:10 PM', duration: '9h 15m', status: 'PRESENT', date: '2026-11-14' },
  { id: '18af85ec-8c76-466f-ac4c-b2e1a91fe165', staffId: 'f46cc299-13f0-46ed-a6c2-a42e8bbd6287', name: 'Sahil Joshi', role: 'MANAGER', branchName: 'Bandra West', shift: 'MORNING', checkInTime: '06:05 AM', checkOutTime: '03:00 PM', duration: '8h 55m', status: 'PRESENT', date: '2026-11-14' },
  { id: 'b9ea454e-7f21-4138-ad67-c1e9643cb2f5', staffId: '5fe56d45-4479-425e-8fc8-2e490ade0197', name: 'Dev Malhotra', role: 'MANAGER', branchName: 'Powai', shift: 'MORNING', checkInTime: '06:20 AM', checkOutTime: null, duration: 'In Progress', status: 'LATE', date: '2026-11-14', adminNotes: 'Biometric sync delayed' },
  { id: 'd121e137-a05e-4251-9b3a-51217912023c', staffId: '2a61c86c-b482-4198-abf9-37b0a70bbed9', name: 'Priya Shah', role: 'SENIOR_TRAINER', branchName: 'Andheri East', shift: 'EVENING', checkInTime: '01:50 PM', checkOutTime: '10:30 PM', duration: '8h 40m', status: 'PRESENT', date: '2026-11-14' },
  { id: '4ff1e146-a1e5-4da8-9f58-fb77997909f4', staffId: '1e6044bf-0e1f-4270-969d-4102c201e6c7', name: 'Maya Singh', role: 'TRAINER', branchName: 'Bandra West', shift: 'EVENING', checkInTime: '02:00 PM', checkOutTime: '10:00 PM', duration: '8h 00m', status: 'PRESENT', date: '2026-11-14' },
  { id: '9a4bc219-ba08-4944-a111-c15a5bc12955', staffId: 'cd892d9b-a5d4-42a6-823d-171ddae4d93a', name: 'Aman Khan', role: 'FRONT_DESK', branchName: 'Andheri East', shift: 'MORNING', checkInTime: '06:00 AM', checkOutTime: '02:30 PM', duration: '8h 30m', status: 'PRESENT', date: '2026-11-14' },
  { id: '21ae2691-087c-4768-994f-505241b0ac57', staffId: '6176feeb-b77e-462e-8d1e-562320c67375', name: 'Vikas Singh', role: 'TRAINER', branchName: 'Powai', shift: 'GENERAL', checkInTime: '09:05 AM', checkOutTime: '06:15 PM', duration: '9h 10m', status: 'PRESENT', date: '2026-11-14' },
  { id: 'efce8517-b758-4d4b-8322-3f7eb921d9fd', staffId: 'd1c1a20a-dbdb-4ee0-bee2-c512ee73e5df', name: 'Karan Mehra', role: 'MAINTENANCE', branchName: 'Thane', shift: 'MORNING', checkInTime: '—', checkOutTime: null, duration: '—', status: 'ON_LEAVE', date: '2026-11-14', adminNotes: 'Approved sick leave' },
];
