// RESPONSIBILITY: Runtime Zod schemas for Admin Data Export requests and responses.
// DATA FLOW: form/preset inputs & API responses -> Zod runtime validation -> AdminDataExportApi / hook.

import { z } from 'zod';
import {
  ADMIN_DATA_EXPORT_DATA_TYPES,
  ADMIN_DATA_EXPORT_FORMATS,
} from '@/app/frontend_admin/admin_data_export/data_export_requests/constants/AdminDataExportRequestsConstants';

const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/;

function isRealCalendarDate(value: string): boolean {
  if (!isoDatePattern.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

const isoCalendarDateSchema = z.string().refine(isRealCalendarDate, 'Invalid date');

const MAX_EXPORT_RANGE_DAYS = 366;
const MS_PER_DAY = 86_400_000;

function diffCalendarDays(fromDate: string, toDate: string): number {
  return Math.round(
    (Date.parse(`${toDate}T00:00:00.000Z`) - Date.parse(`${fromDate}T00:00:00.000Z`)) / MS_PER_DAY,
  );
}

export function isValidExportDateRange(fromDate: string, toDate: string): boolean {
  if (!isRealCalendarDate(fromDate) || !isRealCalendarDate(toDate)) return false;
  if (fromDate > toDate) return false;
  return diffCalendarDays(fromDate, toDate) + 1 <= MAX_EXPORT_RANGE_DAYS;
}

export const adminDataExportBranchSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  isPrimary: z.boolean(),
});

export const adminDataExportBranchesSchema = z.array(adminDataExportBranchSchema);

export type AdminDataExportBranch = z.infer<typeof adminDataExportBranchSchema>;

export const adminDataExportRequestSchema = z.object({
  dataType: z.enum(ADMIN_DATA_EXPORT_DATA_TYPES),
  format: z.enum(ADMIN_DATA_EXPORT_FORMATS),
  branchId: z.string().uuid().optional(),
  targetGym: z.string().min(1).max(80),
  fromDate: isoCalendarDateSchema,
  toDate: isoCalendarDateSchema,
  presetId: z.string().min(1).optional(),
}).superRefine((value, ctx) => {
  if (value.fromDate > value.toDate) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['toDate'], message: 'End date must be on or after start date.' });
  } else if (diffCalendarDays(value.fromDate, value.toDate) + 1 > MAX_EXPORT_RANGE_DAYS) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['toDate'], message: 'Export date range cannot exceed 366 days.' });
  }
});

export type AdminDataExportRequestPayload = z.infer<typeof adminDataExportRequestSchema>;

export const adminDataExportResponseSchema = z.object({
  requestId: z.string().min(1),
  status: z.enum(['QUEUED', 'PROCESSING', 'COMPLETED']),
  dataType: z.string().optional(),
  format: z.string().optional(),
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
  branchId: z.string().nullable().optional(),
  expiresAt: z.string().optional(),
  downloadUrl: z.string().url().optional(),
  fileContent: z.string().optional(),
  filename: z.string().min(1).optional(),
  mimeType: z.string().min(1).optional(),
});

export type AdminDataExportResponseData = z.infer<typeof adminDataExportResponseSchema>;
