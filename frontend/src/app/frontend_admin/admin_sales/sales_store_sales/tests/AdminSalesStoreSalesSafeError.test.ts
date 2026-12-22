// RESPONSIBILITY: Verifies sensitive backend/internal error masking for sales_store_sales.
import { describe, expect, it } from 'vitest';
import { StatusCodes } from 'http-status-codes';
import { getSafeAdminSalesStoreSalesErrorMessage } from '@/app/frontend_admin/admin_sales/sales_store_sales/components/feedback/AdminSalesStoreSalesSafeError';
import { getAdminBackendMessage } from '@/app/frontend_admin/admin_sales/sales_store_sales/components/feedback/AdminSalesStoreSalesBackendMessage';

describe('AdminSalesStoreSalesSafeError', () => {
  it('preserves safe plain-text client errors', () => {
    expect(getSafeAdminSalesStoreSalesErrorMessage(new Error('Invalid store filter.'))).toBe('Invalid store filter.');
    expect(getAdminBackendMessage({ statusCode: StatusCodes.BAD_REQUEST, message: 'Order page out of range.' })).toBe('Order page out of range.');
  });

  it('masks 5xx and sensitive SQL/HTML/JS/network/stack messages', () => {
    expect(getSafeAdminSalesStoreSalesErrorMessage({ statusCode: StatusCodes.INTERNAL_SERVER_ERROR, message: 'Internal failure' })).toBeNull();
    expect(getSafeAdminSalesStoreSalesErrorMessage(new Error('SELECT * FROM store_orders WHERE id = 1'))).toBeNull();
    expect(getSafeAdminSalesStoreSalesErrorMessage(new Error('<script>alert(1)</script>'))).toBeNull();
    expect(getSafeAdminSalesStoreSalesErrorMessage(new Error('TypeError: cannot read x'))).toBeNull();
    expect(getSafeAdminSalesStoreSalesErrorMessage(new Error('Failed to fetch'))).toBeNull();
    expect(getSafeAdminSalesStoreSalesErrorMessage(new Error('Error at load (/src/app/page.tsx:10:5)'))).toBeNull();
  });
});
