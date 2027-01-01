// RESPONSIBILITY: Deterministic tenant/branch seed fixtures for sales-overview unit specs (Gate 8).
// FLOW: Service & contract specs -> import immutable integer minor-unit fixtures.

import { UserRole } from '@/core/constants/auth.roles.constants';

import type {
  SalesAllMembershipsWireData,
  SalesMembershipReportWireData,
  SalesOverviewWireData,
  SalesPendingPaymentsWireData,
} from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-types/manager-sales-overview.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

export const SEED_GYM_ID = '11111111-1111-4111-8111-111111111111';
export const SEED_BRANCH_ID = '22222222-2222-4222-8222-222222222222';
export const SEED_REQUEST_ID = '33333333-3333-4333-8333-333333333333';

export const SEED_MANAGER_ACTOR: AuthenticatedActor = {
  userId: '44444444-4444-4444-8444-444444444444',
  role: UserRole.MANAGER,
  deviceSessionId: '55555555-5555-4555-8555-555555555555',
  permVersion: 1,
};

export const SEED_OVERVIEW_DATA: SalesOverviewWireData = {
  currency: 'INR',
  hasMixedCurrencies: false,
  currencyTotals: [{ currency: 'INR', revenueMinor: '12400000', transactionCount: 2 }],
  monthlyRevenue: [
    { month: '2026-05', revenue: 5900000, storeRevenue: 750000, newMembers: 20 },
    { month: '2026-06', revenue: 6500000, storeRevenue: 900000, newMembers: 25 },
  ],
};

export const SEED_MEMBERSHIP_REPORT: SalesMembershipReportWireData = {
  currency: 'INR',
  hasMixedCurrencies: false,
  currencyTotals: [{ currency: 'INR', revenueMinor: '1500000', transactionCount: 1 }],
  report: [
    {
      id: 1,
      name: 'Annual Gold',
      plan: 'Annual Gold',
      totalMembers: 10,
      activeMembers: 8,
      revenue: 1400000,
      receivable: 1500000,
      received: 1500000,
      remaining: 0,
      refund: 100000,
    },
  ],
  totals: {
    activeCount: 8,
    revenue: 1400000,
    totalReceivable: 1500000,
    totalReceived: 1500000,
    remaining: 0,
    refunds: 100000,
  },
  total: 1,
  page: 1,
  limit: 10,
};

export const SEED_PENDING_PAYMENTS: SalesPendingPaymentsWireData = {
  members: [
    {
      id: '66666666-6666-4666-8666-666666666666',
      name: 'Amit Kumar',
      email: 'amit@example.com',
      phone: '9876543210',
      gender: 'MALE',
      planId: '77777777-7777-4777-8777-777777777777',
      plan: 'Quarterly',
      status: 'ACTIVE',
      joinDate: '2026-06-01',
      expiryDate: '2026-09-01',
      paidAmount: 200000,
      pendingAmount: 200000,
      daysOverdue: 15,
      createdAt: '2026-06-01T00:00:00.000Z',
    },
  ],
  total: 200000,
  totalCount: 1,
  page: 1,
  limit: 10,
};

export const SEED_ALL_MEMBERSHIPS: SalesAllMembershipsWireData = {
  members: [
    {
      id: '88888888-8888-4888-8888-888888888888',
      name: 'Rahul Sharma',
      email: 'rahul@example.com',
      phone: '9123456789',
      gender: 'MALE',
      planId: '77777777-7777-4777-8777-777777777777',
      plan: { id: '77777777-7777-4777-8777-777777777777', name: 'Annual Gold', tier: 'GOLD' },
      status: 'ACTIVE',
      joinDate: '2026-01-10',
      expiryDate: '2027-01-10',
      paidAmount: 1500000,
      pendingAmount: 0,
      createdAt: '2026-01-10T00:00:00.000Z',
    },
  ],
  total: 1,
  page: 1,
  limit: 10,
};
