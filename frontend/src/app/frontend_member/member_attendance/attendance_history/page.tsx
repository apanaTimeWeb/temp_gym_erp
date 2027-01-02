import type { Metadata } from 'next';

import MemberAttendanceHistoryMain from '@/app/frontend_member/member_attendance/attendance_history/components/MemberAttendanceHistoryMain';

export const metadata: Metadata = {
  title: 'Attendance History | GymSmart 360 ERP',
  description: 'Review your gym visits and perform daily QR check-in.',
};

export default function MemberAttendancePage() {
  return <MemberAttendanceHistoryMain />;
}
