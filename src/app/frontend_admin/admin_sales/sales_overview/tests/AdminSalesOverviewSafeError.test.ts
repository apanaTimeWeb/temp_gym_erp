// RESPONSIBILITY: Verifies sensitive backend/internal error masking for sales_overview.
import { describe, expect, it } from 'vitest';
import { StatusCodes } from 'http-status-codes';
import { getSafeAdminSalesOverviewErrorMessage } from '@/app/frontend_admin/admin_sales/sales_overview/components/feedback/AdminSalesOverviewSafeError';
import { getAdminBackendMessage } from '@/app/frontend_admin/admin_sales/sales_overview/components/feedback/AdminSalesOverviewBackendMessage';

describe('AdminSalesOverviewSafeError', () => {
  it('preserves safe plain-text client errors', () => {
    expect(getSafeAdminSalesOverviewErrorMessage(new Error('Invalid date range selected.'))).toBe('Invalid date range selected.');
    expect(getAdminBackendMessage({ statusCode: StatusCodes.BAD_REQUEST, message: 'Branch filter is invalid.' })).toBe('Branch filter is invalid.');
  });

  it('masks 5xx and sensitive SQL/HTML/JS/network/stack messages', () => {
    expect(getSafeAdminSalesOverviewErrorMessage({ statusCode: StatusCodes.INTERNAL_SERVER_ERROR, message: 'Internal failure' })).toBeNull();
    expect(getSafeAdminSalesOverviewErrorMessage(new Error('SELECT * FROM sales_overview WHERE id = 1'))).toBeNull();
    expect(getSafeAdminSalesOverviewErrorMessage(new Error('<script>alert(1)</script>'))).toBeNull();
    expect(getSafeAdminSalesOverviewErrorMessage(new Error('TypeError: undefined is not a function'))).toBeNull();
    expect(getSafeAdminSalesOverviewErrorMessage(new Error('Failed to fetch'))).toBeNull();
    expect(getSafeAdminSalesOverviewErrorMessage(new Error('Error at load (/src/app/page.tsx:10:5)'))).toBeNull();
  });
});
