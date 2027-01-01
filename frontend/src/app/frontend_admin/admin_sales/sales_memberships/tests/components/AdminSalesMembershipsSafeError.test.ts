// RESPONSIBILITY: Verifies sensitive backend/internal error masking for sales_memberships.
import { describe, expect, it } from 'vitest';
import { StatusCodes } from 'http-status-codes';
import { getSafeAdminSalesMembershipsErrorMessage } from '@/app/frontend_admin/admin_sales/sales_memberships/components/feedback/AdminSalesMembershipsSafeError';
import { getAdminBackendMessage } from '@/app/frontend_admin/admin_sales/sales_memberships/components/feedback/AdminSalesMembershipsBackendMessage';

describe('AdminSalesMembershipsSafeError', () => {
  it('preserves safe plain-text client errors', () => {
    expect(getSafeAdminSalesMembershipsErrorMessage(new Error('Invalid membership filter.'))).toBe('Invalid membership filter.');
    expect(getAdminBackendMessage({ statusCode: StatusCodes.BAD_REQUEST, message: 'Page number is invalid.' })).toBe('Page number is invalid.');
  });

  it('masks 5xx and sensitive SQL/HTML/JS/network/stack messages', () => {
    expect(getSafeAdminSalesMembershipsErrorMessage({ statusCode: StatusCodes.INTERNAL_SERVER_ERROR, message: 'Internal failure' })).toBeNull();
    expect(getSafeAdminSalesMembershipsErrorMessage(new Error('SELECT * FROM members WHERE id = 1'))).toBeNull();
    expect(getSafeAdminSalesMembershipsErrorMessage(new Error('<img src=x onerror=alert(1)>'))).toBeNull();
    expect(getSafeAdminSalesMembershipsErrorMessage(new Error('ReferenceError: x is not defined'))).toBeNull();
    expect(getSafeAdminSalesMembershipsErrorMessage(new Error('Failed to fetch'))).toBeNull();
    expect(getSafeAdminSalesMembershipsErrorMessage(new Error('Error at load (/src/app/page.tsx:10:5)'))).toBeNull();
  });
});
