// RESPONSIBILITY: Raw SQL row types, date window types, and canonical response interfaces for sales-overview.
// FLOW: Domain/Repos -> Mappers -> QueryService -> QueryController.

import type { SalesOverviewDateRange } from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-constants/admin-sales-overview.constants';

export type SalesBucketGranularity = 'DAY' | 'MONTH' | 'YEAR';

export interface SalesDateWindow {
  readonly range: SalesOverviewDateRange;
  readonly startDate: string;
  readonly endDate: string;
  readonly timezone: string;
  readonly granularity: SalesBucketGranularity;
}

export interface RawPaymentBucketRow {
  readonly bucket_date: string;
  readonly revenue_minor: string;
}

export interface RawMemberBucketRow {
  readonly bucket_date: string;
  readonly new_members: number;
}

export interface RawCurrencyTotalRow {
  readonly currency: string;
  readonly revenue_minor: string;
  readonly transaction_count: number;
}

export interface RawReferralRevenueRow {
  readonly source: string;
  readonly source_code: string;
  readonly currency: string;
  readonly revenue_minor: string;
  readonly transaction_count: number;
}

export interface OverviewDataPoint {
  readonly date: string;
  readonly revenue: number;
  readonly newMembers: number;
  readonly revenueMinor: string;
  readonly currency: string;
}

export interface OverviewCurrencyTotal {
  readonly currency: string;
  readonly revenueMinor: string;
  readonly transactionCount: number;
}

export interface SalesOverviewData {
  readonly monthlyRevenue: OverviewDataPoint[];
  readonly currency: string;
  readonly hasMixedCurrencies: boolean;
  readonly currencyTotals: OverviewCurrencyTotal[];
  readonly range: SalesOverviewDateRange;
  readonly startDate: string;
  readonly endDate: string;
  readonly timezone: string;
  readonly granularity: SalesBucketGranularity;
}

export interface ReferralDataPoint {
  readonly source: string;
  readonly sourceCode: string;
  readonly revenue: number;
  readonly revenueMinor: string;
  readonly currency: string;
  readonly transactionCount: number;
}

export interface SalesOverviewResult {
  readonly success: true;
  readonly message: string;
  readonly data: SalesOverviewData;
  readonly requestId: string;
}

export interface SalesReferralsResult {
  readonly success: true;
  readonly message: string;
  readonly data: ReferralDataPoint[];
  readonly requestId: string;
}
