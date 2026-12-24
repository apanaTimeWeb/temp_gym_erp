import { describe, expect, it } from 'vitest';
import type { Member } from '@/app/frontend_admin/admin_sales/sales_memberships/types/AdminSalesMembershipsTypes';
import { filterAdminSalesMembershipsMembers } from '@/app/frontend_admin/admin_sales/sales_memberships/utils/AdminSalesMembershipsFilterMembers';

const rows: Member[] = [
  { id: '660bf9a5-cb2b-4245-b4d5-958abcdd3e8d', name: 'Asha Khan', email: 'asha@example.test', phone: '111', gender: 'FEMALE', branch: 'North', planId: '33333333-3333-4333-8333-333333333301', plan: { id: '33333333-3333-4333-8333-333333333301', name: 'Growth', tier: 'Gold' }, billingCycle: 'monthly', status: 'ACTIVE', joinDate: '2026-01-01', expiryDate: '2027-01-01', paidAmount: 1200, pendingAmount: 0, createdAt: '2026-01-01' },
  { id: '6cc780ba-3248-4071-b98a-9e15abd4d129', name: 'Ravi Patel', email: 'ravi@example.test', phone: '222', gender: 'MALE', branch: 'South', planId: '33333333-3333-4333-8333-333333333302', plan: { id: '33333333-3333-4333-8333-333333333302', name: 'Starter', tier: 'Silver' }, billingCycle: 'monthly', status: 'ACTIVE', joinDate: '2026-02-01', expiryDate: '2027-02-01', paidAmount: 500, pendingAmount: 0, createdAt: '2026-02-01' },
];

describe('filterAdminSalesMembershipsMembers', () => {
  it('filters by member name, contact, branch, or plan', () => {
    expect(filterAdminSalesMembershipsMembers(rows, 'asha')).toHaveLength(1);
    expect(filterAdminSalesMembershipsMembers(rows, 'starter')[0]?.id).toBe('6cc780ba-3248-4071-b98a-9e15abd4d129');
  });
  it('returns the original rows for empty search', () => {
    expect(filterAdminSalesMembershipsMembers(rows, '  ')).toEqual(rows);
  });
});
