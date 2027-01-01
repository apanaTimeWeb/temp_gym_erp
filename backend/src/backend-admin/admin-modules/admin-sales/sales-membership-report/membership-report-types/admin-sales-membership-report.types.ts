// RESPONSIBILITY: Internal TENANT_DB row types and canonical API response contracts for sales-membership-report.
// FLOW: ReadRepository -> Mapper -> QueryService -> QueryController.

import type { SALES_MEM_REPORT_RANGES } from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-constants/admin-sales-membership-report.constants';

export type SalesMemReportRange = (typeof SALES_MEM_REPORT_RANGES)[number];

export interface SalesMemReportWindow {
  readonly range: SalesMemReportRange;
  readonly startDate: string;
  readonly endDate: string;
  readonly timezone: string;
}

export interface SalesMemReportRawPlanRow {
  readonly planId: string;
  readonly planName: string;
  readonly currencyCode: string;
  readonly totalMembers: number;
  readonly activeMembers: number;
  readonly receivableMinor: string;
  readonly receivedMinor: string;
  readonly remainingMinor: string;
  readonly renewalCount: number;
  readonly refundMinor: string;
  readonly referralSource: string | null;
  readonly couponCode: string | null;
}

export interface SalesMemReportRawRefundSummary {
  readonly refundsMinor: string;
  readonly unattributedRefundsMinor: string;
  readonly currencyCode: string | null;
}

export interface SalesMemReportItemView {
  readonly id: number;
  readonly planId: string;
  readonly name: string;
  readonly plan: string;
  readonly currencyCode: string;
  readonly totalMembers: number;
  readonly activeMembers: number;
  readonly revenue: number;
  readonly revenueMinor: string;
  readonly receivable: number;
  readonly receivableMinor: string;
  readonly received: number;
  readonly receivedMinor: string;
  readonly remaining: number;
  readonly remainingMinor: string;
  readonly refund: number;
  readonly refundMinor: string;
  readonly refundAttributed: boolean;
  readonly renewalCount: number;
  readonly referralSource?: string;
  readonly couponCode?: string;
}

export interface SalesMemReportTotalsView {
  readonly currencyCode: string;
  readonly activeCount: number;
  readonly revenue: number;
  readonly revenueMinor: string;
  readonly totalReceivable: number;
  readonly totalReceivableMinor: string;
  readonly totalReceived: number;
  readonly totalReceivedMinor: string;
  readonly remaining: number;
  readonly remainingMinor: string;
  readonly refunds: number;
  readonly refundsMinor: string;
  readonly unattributedRefundsMinor: string;
  readonly refundAttributedByPlan: boolean;
}

export interface SalesMemReportDataView {
  readonly report: SalesMemReportItemView[];
  readonly totals: SalesMemReportTotalsView;
}

export type SalesMemReportResult = {
  readonly success: true;
  readonly message: string;
  readonly data: SalesMemReportDataView;
  readonly requestId: string;
};
