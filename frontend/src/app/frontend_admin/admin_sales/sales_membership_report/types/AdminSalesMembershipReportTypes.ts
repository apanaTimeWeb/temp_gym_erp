// RESPONSIBILITY: Types returned and rendered by the Sales membership-report workflow only.
import type { QueryStatus } from '@tanstack/react-query';
import { DATE_FILTERS } from '@/app/frontend_admin/admin_sales/sales_membership_report/constants/AdminSalesMembershipReportConstants';

export type DateFilter = (typeof DATE_FILTERS)[number];

export interface MembershipReportItem {
  id?: number;
  planId?: string;
  name?: string;
  currencyCode?: string;
  totalMembers?: number;
  activeMembers?: number;
  revenue?: number;
  revenueMinor?: string;
  plan?: string;
  receivable?: number;
  receivableMinor?: string;
  received?: number;
  receivedMinor?: string;
  remaining?: number;
  remainingMinor?: string;
  refund?: number;
  refundMinor?: string;
  refundAttributed?: boolean;
  referralSource?: string;
  couponCode?: string;
  renewalCount?: number;
}

export interface MembershipTotals {
  currencyCode?: string;
  activeCount?: number;
  revenue?: number;
  revenueMinor?: string;
  totalReceivable?: number;
  totalReceivableMinor?: string;
  totalReceived?: number;
  totalReceivedMinor?: string;
  remaining?: number;
  remainingMinor?: string;
  refunds?: number;
  refundsMinor?: string;
  unattributedRefundsMinor?: string;
  refundAttributedByPlan?: boolean;
}

export interface AdminSalesMembershipReportState {
  isCustomRangeBlocked: boolean;
  startDate: string;
  endDate: string;
  search: string;
  setSearch: (search: string) => void;
  membershipReport: MembershipReportItem[];
  membershipTotals: MembershipTotals;
  membershipReportStatus: QueryStatus;
  membershipReportError: string;
  retryMembershipReport: () => Promise<unknown>;
}
