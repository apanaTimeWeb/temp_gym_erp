// RESPONSIBILITY: Verifies sensitive backend/internal error masking for sales_membership_report.
import { describe, expect, it } from 'vitest';
import { StatusCodes } from 'http-status-codes';
import { getSafeAdminSalesMembershipReportErrorMessage } from '@/app/frontend_admin/admin_sales/sales_membership_report/components/feedback/AdminSalesMembershipReportSafeError';
import { getAdminBackendMessage } from '@/app/frontend_admin/admin_sales/sales_membership_report/components/feedback/AdminSalesMembershipReportBackendMessage';

describe('AdminSalesMembershipReportSafeError', () => {
  it('returns short plain-text client messages unchanged', () => {
    expect(getSafeAdminSalesMembershipReportErrorMessage(new Error('Selected date range is invalid.'))).toBe('Selected date range is invalid.');
    expect(getAdminBackendMessage({ statusCode: StatusCodes.BAD_REQUEST, message: 'Branch filter is invalid.' })).toBe('Branch filter is invalid.');
  });

  it('masks 5xx errors and sensitive SQL/HTML/network/stack strings', () => {
    expect(getSafeAdminSalesMembershipReportErrorMessage({ statusCode: StatusCodes.INTERNAL_SERVER_ERROR, message: 'Internal failure' })).toBeNull();
    expect(getSafeAdminSalesMembershipReportErrorMessage(new Error('SELECT * FROM memberships WHERE id = 1'))).toBeNull();
    expect(getSafeAdminSalesMembershipReportErrorMessage(new Error('<script>alert(1)</script>'))).toBeNull();
    expect(getSafeAdminSalesMembershipReportErrorMessage(new Error('TypeError: Cannot read properties of undefined'))).toBeNull();
    expect(getSafeAdminSalesMembershipReportErrorMessage(new Error('Failed to fetch'))).toBeNull();
    expect(getSafeAdminSalesMembershipReportErrorMessage(new Error('Error at load (/src/app/page.tsx:10:5)'))).toBeNull();
  });
});
