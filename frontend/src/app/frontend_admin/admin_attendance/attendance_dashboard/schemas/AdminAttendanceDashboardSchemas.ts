// RESPONSIBILITY: Defines runtime validation schemas for attendance_dashboard API boundaries and forms.
// DATA FLOW: API/form boundary → Zod schema → validated typed data or field-level errors → owning hook/view (admin_attendance/attendance_dashboard/schemas/AdminAttendanceDashboardSchemas.ts)

import { z } from 'zod';
import {
  ADMIN_NOTES_MAX_LENGTH,
  STAFF_NAME_MAX_LENGTH,
  TIME_FORMAT_REGEX,
} from '@/app/frontend_admin/admin_attendance/attendance_dashboard/constants/AdminAttendanceDashboardConstants';

export const statusSchema = z.union([
  z.literal('idle'),
  z.literal('loading'),
  z.literal('success'),
  z.literal('error'),
]);

export const attendanceStatusSchema = z.preprocess((v) => typeof v === 'string' ? v.toLowerCase() : v, z.union([
  z.literal('present'),
  z.literal('absent'),
  z.literal('late'),
]));

export const dateRangeFilterSchema = z.union([
  z.literal('today'),
  z.literal('yesterday'),
  z.literal('this_week'),
  z.literal('this_month'),
  z.literal('last_month'),
  z.literal('this_year'),
  z.literal('custom'),
]);

// Source fixtures and the API-facing record contract use ISO timestamps with an
// explicit timezone. Reject display-only strings at this boundary.
const attendanceTimeSchema = z.string().datetime({ offset: true });

export const adminAttendanceRecordSchema = z.object({
  id: z.string(),
  memberId: z.string(),
  memberName: z.string(),
  memberPhone: z.string(),
  branchId: z.string(),
  branchName: z.string(),
  checkInTime: attendanceTimeSchema.nullable(),
  checkOutTime: attendanceTimeSchema.nullable(),
  date: z.string(),
  status: attendanceStatusSchema,
  planName: z.string(),
  trainerId: z.string().optional(),
  trainerName: z.string().optional(),
  sessionType: z.preprocess((v) => {
    if (typeof v !== 'string') return v;
    const u = v.toUpperCase();
    if (u === 'GENERAL') return 'General';
    if (u === 'PT') return 'PT';
    if (u === 'CLASS') return 'Class';
    return v;
  }, z.union([z.literal('General'), z.literal('PT'), z.literal('Class')])).optional(),
  checkInMethod: z.preprocess((v) => {
    if (typeof v !== 'string') return v;
    const u = v.toUpperCase();
    if (u === 'QR') return 'QR';
    if (u === 'MANUAL') return 'Manual';
    if (u === 'BIOMETRIC') return 'Biometric';
    return v;
  }, z.union([z.literal('QR'), z.literal('Manual'), z.literal('Biometric')])).optional(),
});

export const adminAttendanceSummarySchema = z.object({
  todayTotal: z.number().int().nonnegative(),
  todayPresent: z.number().int().nonnegative(),
  todayLate: z.number().int().nonnegative(),
  weeklyAverage: z.number().nonnegative(),
  peakHour: z.string(),
  trendVsLastWeek: z.number(),
  uniqueMembersThisMonth: z.number().int().nonnegative(),
});

export const adminAttendanceTrendPointSchema = z.object({
  date: z.string(),
  count: z.number().int().nonnegative(),
});

export const staffAttendanceRoleSchema = z.enum([
  'Manager',
  'Senior Trainer',
  'Trainer',
  'Front Desk',
  'Maintenance',
]);

export const staffAttendanceShiftSchema = z.enum([
  'Morning (06:00 - 15:00)',
  'Evening (14:00 - 23:00)',
  'General (09:00 - 18:00)',
]);

export const staffAttendanceFormStatusSchema = z.enum(['present', 'late', 'on-leave']);
export const staffAttendanceStatusSchema = z.preprocess((v) => typeof v === 'string' ? v.toLowerCase().replace(/_/g, '-') : v, staffAttendanceFormStatusSchema);

export const staffAttendanceRecordSchema = z.object({
  id: z.string(),
  staffId: z.string().optional(),
  name: z.string(),
  role: staffAttendanceRoleSchema,
  branchName: z.string(),
  shift: staffAttendanceShiftSchema,
  checkInTime: z.string(),
  checkOutTime: z.string().nullable(),
  duration: z.string(),
  status: staffAttendanceStatusSchema,
  date: z.string(),
  adminNotes: z.string().nullable().optional(),
});

export const staffReferenceOptionSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: staffAttendanceRoleSchema,
  branchName: z.string(),
  shift: staffAttendanceShiftSchema,
});

export const staffAttendanceListDataSchema = z.object({
  items: z.array(staffAttendanceRecordSchema),
  counts: z.object({
    total: z.number().int().nonnegative(),
    present: z.number().int().nonnegative(),
    late: z.number().int().nonnegative(),
    onLeave: z.number().int().nonnegative(),
  }),
});

export const staffAttendanceFormSchema = z
  .object({
    staffId: z.string().optional(),
    name: z
      .string()
      .trim()
      .min(2, 'VALIDATION_STAFF_NAME_REQUIRED')
      .max(STAFF_NAME_MAX_LENGTH, 'VALIDATION_STAFF_NAME_TOO_LONG'),
    role: staffAttendanceRoleSchema,
    branchName: z
      .string()
      .trim()
      .min(1, 'VALIDATION_BRANCH_REQUIRED')
      .max(STAFF_NAME_MAX_LENGTH, 'VALIDATION_BRANCH_REQUIRED'),
    shift: staffAttendanceShiftSchema,
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'VALIDATION_DATE_REQUIRED'),
    status: staffAttendanceFormStatusSchema,
    checkInTime: z.string().trim().max(20, 'VALIDATION_TIME_INVALID'),
    checkOutTime: z.string().trim().max(20, 'VALIDATION_TIME_INVALID').optional().or(z.literal('')),
    adminNotes: z.string().trim().max(ADMIN_NOTES_MAX_LENGTH, 'VALIDATION_NOTES_TOO_LONG').optional(),
  })
  .superRefine((values, ctx) => {
    if (values.status !== 'on-leave') {
      if (!values.checkInTime || !TIME_FORMAT_REGEX.test(values.checkInTime)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['checkInTime'],
          message: 'VALIDATION_CHECKIN_REQUIRED',
        });
      }
      if (values.checkOutTime && values.checkOutTime !== '—' && !TIME_FORMAT_REGEX.test(values.checkOutTime)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['checkOutTime'],
          message: 'VALIDATION_CHECKOUT_INVALID',
        });
      }
    }
  });

export type StaffAttendanceFormValues = z.infer<typeof staffAttendanceFormSchema>;
