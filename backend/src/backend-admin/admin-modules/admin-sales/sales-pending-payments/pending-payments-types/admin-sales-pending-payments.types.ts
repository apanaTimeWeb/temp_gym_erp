// RESPONSIBILITY: Internal TENANT_DB row types and canonical API response contracts for sales-pending-payments.
// FLOW: ReadRepository -> Mapper -> QueryService -> QueryController.

import type { SALES_PENDING_RANGES } from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-constants/admin-sales-pending-payments.constants';

export type SalesPendingRange = (typeof SALES_PENDING_RANGES)[number];

export interface SalesPendingWindow {
  readonly range: SalesPendingRange;
  readonly startDate: string;
  readonly endDate: string;
  readonly todayInTz: string;
  readonly timezone: string;
}

export interface SalesPendingRawRow {
  readonly subscriptionId: string;
  readonly memberId: string;
  readonly memberName: string;
  readonly memberEmail: string | null;
  readonly memberPhone: string;
  readonly memberGender: string | null;
  readonly memberPhoto: string | null;
  readonly branchName: string;
  readonly planId: string;
  readonly planName: string;
  readonly currencyCode: string;
  readonly joinDate: string;
  readonly startDate: string;
  readonly expiryDate: string;
  readonly daysOverdue: number;
  readonly paidMinor: string;
  readonly dueMinor: string;
  readonly createdAt: string;
}

export interface SalesPendingItemView {
  readonly id: string;
  readonly memberId: string;
  readonly name: string;
  readonly email: string;
  readonly phone: string;
  readonly gender: string;
  readonly branch: string;
  readonly planId: string;
  readonly plan: string;
  readonly billingCycle: string;
  readonly currencyCode: string;
  readonly status: 'PENDING' | 'OVERDUE';
  readonly joinDate: string;
  readonly expiryDate: string;
  readonly paidAmount: number;
  readonly paidAmountMinor: string;
  readonly pendingAmount: number;
  readonly pendingAmountMinor: string;
  readonly daysOverdue: number;
  readonly photo?: string;
  readonly createdAt: string;
}

export interface SalesPendingPaginationMeta {
  readonly page: number;
  readonly limit: number;
  readonly total: number;
  readonly totalPages: number;
}

export interface SalesPendingDataView {
  readonly members: SalesPendingItemView[];
  readonly total: number;
  readonly meta: SalesPendingPaginationMeta;
}

export type SalesPendingResult = {
  readonly success: true;
  readonly message: string;
  readonly data: SalesPendingDataView;
  readonly requestId: string;
};
