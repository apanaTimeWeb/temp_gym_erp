import { describe, expect, it } from 'vitest';
import type { PendingPaymentMember } from '@/app/frontend_admin/admin_sales/sales_pending_payments/types/AdminSalesPendingPaymentsTypes';
import { filterAdminSalesPendingPaymentsRows } from '@/app/frontend_admin/admin_sales/sales_pending_payments/utils/AdminSalesPendingPaymentsFilterRows';

const rows: PendingPaymentMember[] = [
  { id: '660bf9a5-cb2b-4245-b4d5-958abcdd3e8d', name: 'Asha Khan', email: 'asha@example.test', phone: '111', gender: 'FEMALE', branch: 'North', planId: '33333333-3333-4333-8333-333333333301', plan: 'Growth', billingCycle: 'monthly', status: 'PENDING', joinDate: '2026-01-01', expiryDate: '2027-01-01', paidAmount: 200, pendingAmount: 500, createdAt: '2026-01-01', daysOverdue: 2 },
  { id: '6cc780ba-3248-4071-b98a-9e15abd4d129', name: 'Ravi Patel', email: 'ravi@example.test', phone: '222', gender: 'MALE', branch: 'South', planId: '33333333-3333-4333-8333-333333333302', plan: 'Starter', billingCycle: 'monthly', status: 'PENDING', joinDate: '2026-02-01', expiryDate: '2027-02-01', paidAmount: 0, pendingAmount: 700, createdAt: '2026-02-01', daysOverdue: 5 },
];
describe('filterAdminSalesPendingPaymentsRows', () => {
  it('filters pending payments by customer, plan, or branch', () => { expect(filterAdminSalesPendingPaymentsRows(rows, 'starter')[0]?.id).toBe('6cc780ba-3248-4071-b98a-9e15abd4d129'); });
  it('returns every row for a blank query', () => expect(filterAdminSalesPendingPaymentsRows(rows, '')).toEqual(rows));
});
