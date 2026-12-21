// RESPONSIBILITY: Verifies sensitive backend/internal error masking for sales_pending_payments.
import { describe, expect, it } from 'vitest';
import { StatusCodes } from 'http-status-codes';
import { getSafeAdminSalesPendingPaymentsErrorMessage } from '@/app/frontend_admin/admin_sales/sales_pending_payments/components/feedback/AdminSalesPendingPaymentsSafeError';
import { getAdminBackendMessage } from '@/app/frontend_admin/admin_sales/sales_pending_payments/components/feedback/AdminSalesPendingPaymentsBackendMessage';

describe('AdminSalesPendingPaymentsSafeError', () => {
  it('preserves safe plain-text client errors', () => {
    expect(getSafeAdminSalesPendingPaymentsErrorMessage(new Error('Invalid filter parameter.'))).toBe('Invalid filter parameter.');
    expect(getAdminBackendMessage({ statusCode: StatusCodes.BAD_REQUEST, message: 'Page out of range.' })).toBe('Page out of range.');
  });

  it('masks 5xx and sensitive SQL/HTML/JS/network/stack messages', () => {
    expect(getSafeAdminSalesPendingPaymentsErrorMessage({ statusCode: StatusCodes.INTERNAL_SERVER_ERROR, message: 'Internal failure' })).toBeNull();
    expect(getSafeAdminSalesPendingPaymentsErrorMessage(new Error('SELECT * FROM payments WHERE id = 1'))).toBeNull();
    expect(getSafeAdminSalesPendingPaymentsErrorMessage(new Error('<script>alert(1)</script>'))).toBeNull();
    expect(getSafeAdminSalesPendingPaymentsErrorMessage(new Error('TypeError: cannot read x'))).toBeNull();
    expect(getSafeAdminSalesPendingPaymentsErrorMessage(new Error('Failed to fetch'))).toBeNull();
    expect(getSafeAdminSalesPendingPaymentsErrorMessage(new Error('Error at load (/src/app/page.tsx:10:5)'))).toBeNull();
  });
});
