// RESPONSIBILITY: Runtime Zod schemas for Admin Data Export requests and responses.
// DATA FLOW: form/preset inputs & API responses -> Zod runtime validation -> AdminDataExportApi / hook.

import { z } from 'zod';
import {
  ADMIN_DATA_EXPORT_DATA_TYPES,
  ADMIN_DATA_EXPORT_FORMATS,
  ADMIN_DATA_EXPORT_TARGET_GYMS,
} from '@/app/frontend_admin/admin_data_export/data_export_requests/constants/AdminDataExportRequestsConstants';

const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/;

export const adminDataExportRequestSchema = z.object({
  dataType: z.enum(ADMIN_DATA_EXPORT_DATA_TYPES),
  format: z.enum(ADMIN_DATA_EXPORT_FORMATS),
  targetGym: z.enum(ADMIN_DATA_EXPORT_TARGET_GYMS),
  fromDate: z.string().regex(isoDatePattern, 'Invalid start date'),
  toDate: z.string().regex(isoDatePattern, 'Invalid end date'),
  presetId: z.string().min(1).optional(),
});

export type AdminDataExportRequestPayload = z.infer<typeof adminDataExportRequestSchema>;

export const adminDataExportResponseSchema = z.object({
  requestId: z.string().min(1),
  status: z.enum(['QUEUED', 'PROCESSING', 'COMPLETED']),
  downloadUrl: z.string().url().optional(),
  fileContent: z.string().optional(),
  filename: z.string().min(1).optional(),
  mimeType: z.string().min(1).optional(),
});

export type AdminDataExportResponseData = z.infer<typeof adminDataExportResponseSchema>;
