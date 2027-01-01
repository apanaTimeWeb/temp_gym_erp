// RESPONSIBILITY: Internal domain, repository, and FE-matching wire response types for sales-overview.
// FLOW: Repositories -> QueryService -> Controllers/RAG Mapper.

import type { PaginationMeta } from '@/core/types/pagination.types';

/** Single monthly bucket for GET /api/v1/manager/sales/overview (minor units). */
export interface SalesOverviewPointWire {
  month: string;
  revenue: number;
  storeRevenue: number;
  newMembers: number;
}

/** Per-currency summary emitted when aggregating branch sales safely. */
export interface SalesOverviewCurrencyTotalWire {
  currency: string;
  revenueMinor: string;
  transactionCount: number;
}

/** GET /api/v1/manager/sales/overview payload. */
export interface SalesOverviewWireData {
  monthlyRevenue: SalesOverviewPointWire[];
  currency: string;
  hasMixedCurrencies: boolean;
  currencyTotals: SalesOverviewCurrencyTotalWire[];
}

/** Per-plan financial row for GET /api/v1/manager/sales/membership-report (minor units). */
export interface SalesMembershipReportItemWire {
  id: number;
  name: string;
  plan: string;
  totalMembers: number;
  activeMembers: number;
  revenue: number;
  receivable: number;
  received: number;
  remaining: number;
  refund: number;
}

/** Aggregate totals across all matching plans (not just current page). */
export interface SalesMembershipTotalsWire {
  activeCount: number;
  revenue: number;
  totalReceivable: number;
  totalReceived: number;
  remaining: number;
  refunds: number;
}

/** GET /api/v1/manager/sales/membership-report payload. */
export interface SalesMembershipReportWireData {
  report: SalesMembershipReportItemWire[];
  totals: SalesMembershipTotalsWire;
  total: number;
  page: number;
  limit: number;
  currency: string;
  hasMixedCurrencies: boolean;
  currencyTotals: SalesOverviewCurrencyTotalWire[];
}

/** Embedded plan object matching FE SalesMemberSnapshot['plan']. */
export interface SalesPlanSummaryWire {
  id: string;
  name: string;
  tier: string;
}

/** Base member projection shared by pending-payments and all-memberships (minor units). */
interface SalesBaseMemberWire {
  id: string;
  name: string;
  email: string;
  phone: string;
  gender: string;
  planId: string;
  status: string;
  joinDate: string;
  expiryDate: string;
  paidAmount: number;
  pendingAmount: number;
  createdAt: string;
}

/** Pending-payment member row for GET /api/v1/manager/sales/pending-payments. */
export interface SalesPendingPaymentMemberWire extends SalesBaseMemberWire {
  plan: string;
  daysOverdue: number;
}

/** GET /api/v1/manager/sales/pending-payments payload (`total` = monetary sum per FE §19). */
export interface SalesPendingPaymentsWireData {
  members: SalesPendingPaymentMemberWire[];
  total: number;
  totalCount: number;
  page: number;
  limit: number;
}

/** Member membership snapshot for GET /api/v1/manager/sales/all-memberships. */
export interface SalesMemberSnapshotWire extends SalesBaseMemberWire {
  plan?: SalesPlanSummaryWire;
}

/** GET /api/v1/manager/sales/all-memberships payload. */
export interface SalesAllMembershipsWireData {
  members: SalesMemberSnapshotWire[];
  total: number;
  page: number;
  limit: number;
}

/** Paginated service result unwrapped cleanly by global ResponseInterceptor. */
export interface SalesPaginatedResult<T> {
  data: T;
  meta: PaginationMeta;
  message: string;
}

/** Resolved inclusive civil-date range in tenant IANA timezone. */
export interface SalesResolvedDateRange {
  from: string;
  to: string;
  todayDate: string;
  invalid?: boolean;
}
