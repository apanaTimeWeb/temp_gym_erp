// RESPONSIBILITY: Owns canonical initial/default values for module form state (zero prefilled demo values per Rule 3B.1).
import { MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES } from '@/app/frontend_manager/manager_attendance/attendance_tracking/constants/manager_attendance_tracking.constants';
import type { AttendanceFormValues } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/manager_attendance_tracking_form.types';

export const EMPTY_ATTENDANCE_FORM: AttendanceFormValues = {
  type: 'MEMBER',
  memberId: '',
  staffId: '',
  date: '',
  endDate: '',
  status: MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.PRESENT,
  checkIn: '',
  sessionType: 'General',
};
