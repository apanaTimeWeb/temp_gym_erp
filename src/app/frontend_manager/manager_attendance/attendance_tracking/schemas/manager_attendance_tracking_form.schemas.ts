import { z } from 'zod';

import { MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES } from '@/app/frontend_manager/manager_attendance/attendance_tracking/constants/manager_attendance_tracking.constants';
import { MANAGER_ATTENDANCE_TRACKING_RECORD_TYPE_VALUES, MANAGER_ATTENDANCE_TRACKING_RECORD_STATUS_VALUES } from '@/app/frontend_manager/manager_attendance/attendance_tracking/constants/manager_attendance_tracking_shared.constants';

/**
 * @description Provides the ManagerAttendanceTrackingFormSchema implementation for the attendance module.
 * Validation messages emit stable translation keys resolved via next-intl in the UI layer.
 * @dependencies Only local module configuration and approved framework primitives.
 * @edge-case Preserves conditional validation for MEMBER vs STAFF, PRESENT time requirement, and LEAVE end-date range.
 */
export const managerAttendanceFormSchema = z.object({
  type: z.enum(MANAGER_ATTENDANCE_TRACKING_RECORD_TYPE_VALUES),
  memberId: z.string().optional(),
  staffId: z.string().optional(),
  date: z.string().min(1, 'VALIDATION_DATE_REQUIRED'),
  endDate: z.string().optional(),
  status: z.enum(MANAGER_ATTENDANCE_TRACKING_RECORD_STATUS_VALUES),
  checkIn: z.string().optional(),
  sessionType: z.enum(['General', 'PT', 'Class']).optional(),
}).superRefine((data, ctx) => {
  if (data.type === 'MEMBER' && !data.memberId) {
    ctx.addIssue({ code: 'custom', message: 'VALIDATION_MEMBER_REQUIRED', path: ['memberId'] });
  }
  if (data.type === 'STAFF' && !data.staffId) {
    ctx.addIssue({ code: 'custom', message: 'VALIDATION_STAFF_REQUIRED', path: ['staffId'] });
  }
  if (data.status === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.PRESENT && (!data.checkIn || data.checkIn.trim() === '')) {
    ctx.addIssue({ code: 'custom', message: 'VALIDATION_CHECKIN_REQUIRED', path: ['checkIn'] });
  }
  if (data.endDate && new Date(data.endDate) < new Date(data.date)) {
    ctx.addIssue({ code: 'custom', message: 'VALIDATION_END_DATE_AFTER_START', path: ['endDate'] });
  }
});
