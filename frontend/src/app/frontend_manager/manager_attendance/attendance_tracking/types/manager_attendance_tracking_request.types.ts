// RESPONSIBILITY: Defines request DTO types sent by Manager attendance API functions.
import type { CheckInMethod } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/manager_attendance_tracking.types';

export interface ManagerMarkAttendanceRequest {
  memberId?: string;
  staffId?: string;
  date: string;
  checkIn?: string | Date;
  type: string;
  status?: string;
  sessionType?: 'General' | 'PT' | 'Class';
  checkInMethod?: CheckInMethod;
}
