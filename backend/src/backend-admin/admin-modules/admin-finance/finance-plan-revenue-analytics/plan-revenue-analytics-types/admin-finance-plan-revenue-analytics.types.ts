// RESPONSIBILITY: Internal TENANT_DB row types and canonical API response contracts for finance-plan-revenue-analytics (Rules 109, 118).
// FLOW: Repo -> Mapper -> QueryService -> QueryController.

import type { PlanRevenuePeriod } from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-constants/admin-finance-plan-revenue-analytics.constants';

export interface PlanRevenueDateWindow {
  readonly period: PlanRevenuePeriod;
  readonly startDate: string;
  readonly endDate: string;
  readonly timezone: string;
}

export interface PlanRevenueRawRow {
  readonly id: string;
  readonly planName: string;
  readonly tier: string;
  readonly currency: string;
  readonly totalRevenueMinor: string;
  readonly activeSubscriptions: number;
  readonly newSignups: number;
  readonly distinctMembers: number;
  readonly repeatMembers: number;
}

export interface PlanRevenueRecordView {
  readonly id: string;
  readonly planName: string;
  readonly tier: string;
  readonly currency: string;
  readonly totalRevenue: number;
  readonly totalRevenueMinor: string;
  readonly activeSubscriptions: number;
  readonly newSignups: number;
  readonly renewalRate: number;
}

export interface PlanRevenuePaginationMeta {
  readonly page: number;
  readonly limit: number;
  readonly total: number;
  readonly totalPages: number;
  readonly hasNextPage: boolean;
  readonly hasPrevPage: boolean;
}

export type PlanRevenueListResult = {
  readonly success: true;
  readonly message: string;
  readonly data: PlanRevenueRecordView[];
  readonly meta: PlanRevenuePaginationMeta;
  readonly requestId: string;
};
