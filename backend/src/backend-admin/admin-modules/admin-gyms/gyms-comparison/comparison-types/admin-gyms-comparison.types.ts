// RESPONSIBILITY: Internal TENANT_DB row types and canonical API response contracts for gyms-comparison (Rules 95, 109, 118).
// FLOW: ReadRepository -> Mapper -> QueryService -> QueryController.

import type { GYMS_COMPARISON_RANGES } from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-constants/admin-gyms-comparison.constants';

export type GymsComparisonRange = (typeof GYMS_COMPARISON_RANGES)[number];
export type GymsComparisonStatus = 'ACTIVE' | 'INACTIVE';

export interface GymsComparisonWindow {
  readonly range: GymsComparisonRange;
  readonly startDate: string;
  readonly endDate: string;
  readonly fromMonth: string;
  readonly toMonth: string;
  readonly timezone: string;
}

export interface GymsComparisonRawRow {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly address: string | null;
  readonly city: string | null;
  readonly state: string | null;
  readonly isActive: boolean;
  readonly openingTime: string | null;
  readonly closingTime: string | null;
  readonly maxCapacity: number | null;
  readonly currency: string;
  readonly grossRevenueMinor: string;
  readonly refundsMinor: string;
  readonly approvedExpensesMinor: string;
  readonly paidPayrollMinor: string;
  readonly activeMembersCount: number;
  readonly staffCount: number;
  readonly equipmentCount: number;
  readonly currentOccupancy: number;
}

export interface ComparisonBranchView {
  readonly id: string;
  readonly name: string;
  readonly branchCode: string;
  readonly location: string;
  readonly status: GymsComparisonStatus;
  readonly revenue: number;
  readonly revenueMinor: string;
  readonly expenses: number;
  readonly expensesMinor: string;
  readonly approvedExpensesMinor: string;
  readonly paidPayrollMinor: string;
  readonly netProfit: number;
  readonly netProfitMinor: string;
  readonly studentsCount: number;
  readonly staffCount: number;
  readonly equipmentCount: number;
  readonly equipmentCountAvailable: boolean;
  readonly currentOccupancy: number;
  readonly maxCapacity: number;
  readonly openingTime: string | null;
  readonly closingTime: string | null;
  readonly currencyCode: string;
}

export type GymsComparisonResult = {
  readonly success: true;
  readonly message: string;
  readonly data: ComparisonBranchView[];
  readonly requestId: string;
};
