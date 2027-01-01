// RESPONSIBILITY: Regression tests for Data Export 366-day calendar span parity with backend assertExportDateRange.
// DATA FLOW: Zod schema & helper -> boundary assertions (<=366d, leap year, >366d, reversed dates, invalid calendar date).

import { describe, expect, it } from 'vitest';
import {
  adminDataExportRequestSchema,
  isValidExportDateRange,
} from '@/app/frontend_admin/admin_data_export/data_export_requests/schemas/AdminDataExportRequestsSchemas';

const base = {
  dataType: 'Members' as const,
  format: 'CSV' as const,
  targetGym: 'All Gyms' as const,
};

describe('adminDataExportRequestSchema 366-day & calendar parity', () => {
  it('accepts leap-year 366-day range and rejects >366 days, reversed ranges, and fake calendar dates', () => {
    expect(adminDataExportRequestSchema.safeParse({ ...base, fromDate: '2024-01-01', toDate: '2024-12-31' }).success).toBe(true);
    expect(isValidExportDateRange('2024-01-01', '2024-12-31')).toBe(true);

    expect(adminDataExportRequestSchema.safeParse({ ...base, fromDate: '2025-01-01', toDate: '2026-01-01' }).success).toBe(true);
    expect(isValidExportDateRange('2025-01-01', '2026-01-01')).toBe(true);

    expect(adminDataExportRequestSchema.safeParse({ ...base, fromDate: '2025-01-01', toDate: '2026-01-02' }).success).toBe(false);
    expect(isValidExportDateRange('2025-01-01', '2026-01-02')).toBe(false);

    expect(adminDataExportRequestSchema.safeParse({ ...base, fromDate: '2026-12-31', toDate: '2026-12-01' }).success).toBe(false);
    expect(isValidExportDateRange('2026-02-30', '2026-03-01')).toBe(false);
  });
});
