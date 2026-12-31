// RESPONSIBILITY: Internal TENANT_DB row types and canonical API response contracts for sales-memberships.
// FLOW: ReadRepository -> Mapper -> QueryService -> QueryController.

import type {
  SALES_MEMBERSHIPS_FILTERS,
  SALES_MEMBERSHIPS_RANGES,
} from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-constants/admin-sales-memberships.constants';

export type SalesMembershipsRange = (typeof SALES_MEMBERSHIPS_RANGES)[number];
export type SalesMembershipsFilter = (typeof SALES_MEMBERSHIPS_FILTERS)[number];

export interface SalesMembershipsWindow {
  readonly range: SalesMembershipsRange;
  readonly startDate: string;
  readonly endDate: string;
  readonly todayInTz: string;
  readonly timezone: string;
}

export interface SalesMembershipRawRow {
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
  readonly planTier: string;
  readonly currencyCode: string;
  readonly status: string;
  readonly joinDate: string;
  readonly startDate: string;
  readonly expiryDate: string;
  readonly daysLeft: number;
  readonly paidMinor: string;
  readonly dueMinor: string;
  readonly createdAt: string;
}

export interface SalesMembershipItemView {
  readonly id: string;
  readonly memberId: string;
  readonly name: string;
  readonly email: string;
  readonly phone: string;
  readonly gender: string;
  readonly branch: string;
  readonly planId: string;
  readonly plan: { readonly id: string; readonly name: string; readonly tier: string };
  readonly billingCycle: string;
  readonly currencyCode: string;
  readonly status: string;
  readonly joinDate: string;
  readonly startDate?: string;
  readonly expiryDate: string;
  readonly paidAmount: number;
  readonly paidAmountMinor: string;
  readonly pendingAmount: number;
  readonly pendingAmountMinor: string;
  readonly photo?: string;
  readonly createdAt: string;
}

export interface SalesMembershipsPaginationMeta {
  readonly page: number;
  readonly limit: number;
  readonly total: number;
  readonly totalPages: number;
}

export interface SalesMembershipsDataView {
  readonly members: SalesMembershipItemView[];
  readonly total: number;
  readonly meta: SalesMembershipsPaginationMeta;
}

export type SalesMembershipsResult = {
  readonly success: true;
  readonly message: string;
  readonly data: SalesMembershipsDataView;
  readonly requestId: string;
};
