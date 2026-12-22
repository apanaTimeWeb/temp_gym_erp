import { describe, expect, it } from 'vitest';
import { calculateSuperadminBillingInvoicesAging } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/utils/SuperadminBillingInvoicesManagementAgingUtils';

import type { SaaSInvoice } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/types/superadmin_billing_invoices_management.types';

const baseInvoice: SaaSInvoice = {
  id: 'base',
  tenantId: 't1',
  tenantName: 'A',
  status: 'PENDING',
  amount: 1000,
  currency: 'INR',
  dueDate: '2026-09-10',
  issuedAt: '2026-09-01',
  invoiceType: 'RECURRING',
  planName: 'Pro',
};

describe('calculateSuperadminBillingInvoicesAging', () => {
  it('throws instead of treating malformed dates as overdue', () => {
    expect(() => calculateSuperadminBillingInvoicesAging([{ ...baseInvoice, id: 'invalid-date', dueDate: 'not-a-date' }], new Date('2026-09-20T12:00:00.000Z'))).toThrow(RangeError);
  });
  it('rejects impossible date-only values instead of normalizing them into another month', () => {
    expect(() => calculateSuperadminBillingInvoicesAging([{ ...baseInvoice, id: 'invalid-calendar', dueDate: '2026-02-31' }], new Date(2026, 2, 1, 12))).toThrow(RangeError);
  });
  it('keeps aging totals separate by currency', () => {
    const result = calculateSuperadminBillingInvoicesAging([
      { ...baseInvoice, id: '1', tenantId: 't1', tenantName: 'A', status: 'PENDING', amount: 1000, currency: 'INR', dueDate: '2026-09-10' },
      { ...baseInvoice, id: '2', tenantId: 't2', tenantName: 'B', status: 'PENDING', amount: 300, currency: 'USD', dueDate: '2026-09-10' },
      { ...baseInvoice, id: '3', tenantId: 't3', tenantName: 'C', status: 'PAID', amount: 2000, currency: 'INR', dueDate: '2026-09-01' },
    ], new Date('2026-09-20T12:00:00.000Z'));
    expect(result.totalUnpaidByCurrency).toEqual({ INR: 1000, USD: 300 });
    expect(result.agingBuckets['0-30 Days'].count).toBe(2);
    expect(result.agingBuckets['0-30 Days'].amountByCurrency).toEqual({ INR: 1000, USD: 300 });
  });
  it('treats a date-only due date as its calendar date regardless of UTC parsing conventions', () => {
    const result = calculateSuperadminBillingInvoicesAging([{ ...baseInvoice, id: 'date-only', amount: 1, dueDate: '2026-09-20' }], new Date(2026, 8, 20, 12));
    expect(result.agingBuckets['Not Yet Due'].count).toBe(1);
  });
});
