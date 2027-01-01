// RESPONSIBILITY: Fixtures for the pending-payments endpoint only.
import { ADMIN_SALES_PENDING_PAYMENT_STATUS } from '@/app/frontend_admin/admin_sales/sales_pending_payments/constants/AdminSalesPendingPaymentsConstants';
import type { PendingPaymentMember } from '@/app/frontend_admin/admin_sales/sales_pending_payments/types/AdminSalesPendingPaymentsTypes';
export const MOCK_ADMIN_PENDING_PAYMENTS: PendingPaymentMember[] = [
  {
    id: '660bf9a5-cb2b-4245-b4d5-958abcdd3e8d', name: 'Ravi Verma', email: 'r***@example.com', phone: '••••••3210', gender: 'Male',
    branch: 'Andheri East', planId: '33333333-3333-4333-8333-333333333301', plan: 'Annual Pro', billingCycle: 'annual', status: ADMIN_SALES_PENDING_PAYMENT_STATUS.PENDING,
    joinDate: '2026-01-15', expiryDate: '2026-01-15', paidAmount: 0, pendingAmount: 18000,
    daysOverdue: 15, createdAt: '2026-01-15T10:00:00Z',
  },
];
