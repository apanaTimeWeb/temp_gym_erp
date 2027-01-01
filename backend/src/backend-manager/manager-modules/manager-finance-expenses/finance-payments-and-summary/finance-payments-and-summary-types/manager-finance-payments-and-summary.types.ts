// RESPONSIBILITY: TypeScript contracts for raw TENANT_DB rows and FE finance wire payloads.
// FLOW: Repositories -> Raw rows -> Mapper -> Wire DTOs / PaginationMeta.

import type {
  FinanceFePaymentMethod,
  FinanceFePaymentStatus,
} from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-constants/manager-finance-payments-and-summary.constants';
import type { PaginationMeta } from '@/core/types/pagination.types';

/** Authoritative DB payment method enum values (Rule 95). */
export type DbPaymentMethod =
  | 'CASH'
  | 'UPI'
  | 'CARD'
  | 'BANK_TRANSFER'
  | 'CHEQUE'
  | 'ONLINE_GATEWAY';

/** Authoritative DB payment status enum values (Rule 95). */
export type DbPaymentStatus =
  | 'PENDING'
  | 'PAID'
  | 'COMPLETED'
  | 'SETTLED'
  | 'PARTIAL'
  | 'FAILED'
  | 'REVERSED'
  | 'REFUNDED';

/** Joined read-only row from TENANT_DB.payments + members + membership_plans. */
export interface RawFinancePaymentRow {
  id: string;
  member_id: string | null;
  amount_minor: number | string;
  gst_amount_minor: number | string;
  discount_minor: number | string;
  method: DbPaymentMethod;
  status: DbPaymentStatus;
  invoice_number: string | null;
  receipt_number: string | null;
  coupon_code: string | null;
  notes: string | null;
  paid_at: Date | string | null;
  created_at: Date | string;
  member_name: string | null;
  member_email: string | null;
  member_phone: string | null;
  plan_name: string | null;
}

/** Joined overdue subscription row from TENANT_DB.member_subscriptions + members + membership_plans. */
export interface RawFinanceDefaulterRow {
  id: string;
  member_id: string;
  member_name: string;
  member_phone: string;
  plan_name: string;
  due_minor: number | string;
  end_date: string | Date;
}

/** Public wire shape matching FE Payment schema 1:1. */
export interface FinancePaymentWireData {
  id: string;
  memberId: string;
  amount: number;
  method: FinanceFePaymentMethod;
  status: FinanceFePaymentStatus;
  notes?: string;
  invoiceNumber: string;
  receiptNumber?: string;
  paidAt: string;
  gstAmount: number;
  discountAmount: number;
  couponCode?: string;
  taxableAmount: number;
  member?: {
    name: string;
    email: string;
    phone: string;
    plan?: { name: string };
  };
}

/** Public wire shape matching FE FinanceDefaulterRecord. */
export interface FinanceDefaulterWireData {
  id: string;
  memberId: string;
  memberName: string;
  memberPhone: string;
  planName: string;
  dueAmount: number;
  dueDate: string;
  daysOverdue: number;
}

/** Public wire shape matching FE FinanceSummary schema 1:1 (integer minor units). */
export interface FinanceSummaryWireData {
  totalRevenue: number;
  monthlyRevenue: number;
  pendingAmount: number;
  totalPayments: number;
  gstCollected: number;
  totalRefunds: number;
  netRevenue: number;
  revenueByMethod: Record<FinanceFePaymentMethod, number>;
  monthlyData: Array<{ month: string; revenue: number; expenses: number }>;
  defaulters: FinanceDefaulterWireData[];
}

/** Filter parameters passed to payments repository. */
export interface FinancePaymentsFilterInput {
  gymId: string;
  branchId: string;
  search?: string;
  status?: FinanceFePaymentStatus;
  method?: FinanceFePaymentMethod;
  dateFrom?: string;
  dateTo?: string;
  timezone: string;
  page: number;
  limit: number;
}

/** Paginated payments list return bundle carrying PaginationMeta. */
export interface FinancePaymentsListResult {
  data: { payments: FinancePaymentWireData[]; total: number };
  meta: PaginationMeta;
}
