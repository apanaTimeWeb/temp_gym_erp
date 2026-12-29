import type { SalesMemberSnapshot } from '@/app/frontend_manager/manager_sales_billing/sales_overview/types/manager_sales_overview_member_snapshot.types';
import type { OverviewDataPoint, MembershipReportItem, PendingPaymentMember } from '@/app/frontend_manager/manager_sales_billing/sales_overview/types/manager_sales_overview.types';

/** @description Isolated mock fixtures aligned 1:1 with BE sales-overview wire shapes (integer minor units, uppercase enums, BRONZE/SILVER/GOLD tiers). */
export const MOCK_SALES_OVERVIEW: OverviewDataPoint[] = [
  { month: '2026-01', revenue: 4500000, storeRevenue: 500000, newMembers: 12 },
  { month: '2026-02', revenue: 5200000, storeRevenue: 600000, newMembers: 18 },
  { month: '2026-03', revenue: 4800000, storeRevenue: 400000, newMembers: 10 },
  { month: '2026-04', revenue: 6100000, storeRevenue: 800000, newMembers: 22 },
  { month: '2026-05', revenue: 5900000, storeRevenue: 750000, newMembers: 20 },
  { month: '2026-06', revenue: 6500000, storeRevenue: 900000, newMembers: 25 },
];

export const MOCK_MEMBERSHIP_REPORT: MembershipReportItem[] = [
  { id: 1, name: 'Rahul Sharma', plan: 'Annual', totalMembers: 14, activeMembers: 12, revenue: 1500000, receivable: 1500000, received: 1500000, remaining: 0, refund: 0 },
  { id: 2, name: 'Priya Singh', plan: 'Monthly', totalMembers: 20, activeMembers: 18, revenue: 150000, receivable: 150000, received: 150000, remaining: 0, refund: 0 },
  { id: 3, name: 'Amit Kumar', plan: 'Quarterly', totalMembers: 8, activeMembers: 5, revenue: 200000, receivable: 400000, received: 200000, remaining: 200000, refund: 0 },
  { id: 4, name: 'Neha Gupta', plan: 'Annual', totalMembers: 10, activeMembers: 9, revenue: 1500000, receivable: 1500000, received: 1500000, remaining: 0, refund: 0 },
];

export const MOCK_PENDING_PAYMENTS: PendingPaymentMember[] = [
  {
    id: '3', name: 'Amit Kumar', email: 'amit@example.com', phone: '9876543210', gender: 'MALE',
    planId: 'plan-quarterly-1', plan: 'Quarterly', daysOverdue: 15, paidAmount: 200000, pendingAmount: 200000,
    status: 'PENDING', joinDate: '2026-01-01', expiryDate: '2026-04-01', createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: '4', name: 'Neha Gupta', email: 'neha@example.com', phone: '8765432109', gender: 'FEMALE',
    planId: 'plan-annual-1', plan: 'Annual', daysOverdue: 10, paidAmount: 1000000, pendingAmount: 500000,
    status: 'PENDING', joinDate: '2026-02-01', expiryDate: '2027-02-01', createdAt: '2026-02-01T00:00:00.000Z',
  },
];

export const MOCK_ALL_MEMBERSHIPS: SalesMemberSnapshot[] = [
  {
    id: '1', name: 'Rahul Sharma', phone: '9876543210', email: 'rahul@example.com', gender: 'MALE',
    status: 'ACTIVE', planId: 'plan-annual-1', plan: { id: 'plan-annual-1', name: 'Annual', tier: 'GOLD' },
    joinDate: '2026-01-10', expiryDate: '2027-01-10', paidAmount: 1500000, pendingAmount: 0, createdAt: '2026-01-10T00:00:00.000Z',
  },
  {
    id: '2', name: 'Priya Singh', phone: '8765432109', email: 'priya@example.com', gender: 'FEMALE',
    status: 'ACTIVE', planId: 'plan-monthly-1', plan: { id: 'plan-monthly-1', name: 'Monthly', tier: 'BRONZE' },
    joinDate: '2026-06-01', expiryDate: '2027-06-01', paidAmount: 150000, pendingAmount: 0, createdAt: '2026-06-01T00:00:00.000Z',
  },
  {
    id: '3', name: 'Amit Kumar', phone: '7654321098', email: 'amit@example.com', gender: 'MALE',
    status: 'INACTIVE', planId: 'plan-quarterly-1', plan: { id: 'plan-quarterly-1', name: 'Quarterly', tier: 'SILVER' },
    joinDate: '2025-08-01', expiryDate: '2025-11-01', paidAmount: 200000, pendingAmount: 200000, createdAt: '2025-08-01T00:00:00.000Z',
  },
  {
    id: '4', name: 'Neha Gupta', phone: '6543210987', email: 'neha@example.com', gender: 'FEMALE',
    status: 'ACTIVE', planId: 'plan-annual-1', plan: { id: 'plan-annual-1', name: 'Annual', tier: 'GOLD' },
    joinDate: '2026-05-20', expiryDate: '2027-05-20', paidAmount: 1000000, pendingAmount: 500000, createdAt: '2026-05-20T00:00:00.000Z',
  },
];
