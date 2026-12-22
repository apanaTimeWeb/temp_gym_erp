// RESPONSIBILITY: Owns module-local branch comparison types so gyms_comparison never imports types or fixtures from sibling domains.
// DATA FLOW: Comparison API/schema -> gyms_comparison hooks/components.

export interface ComparisonBranch {
  id: string;
  name: string;
  branchCode: string;
  location: string;
  status: 'active' | 'inactive' | string;
  revenue: number;
  expenses: number;
  studentsCount: number;
  staffCount: number;
  equipmentCount: number;
  currentOccupancy: number;
  maxCapacity: number;
  openingTime?: string;
  closingTime?: string;
  currencyCode?: string;
}

export type ComparisonMetricFilter = 'all' | 'financial' | 'operations';

export interface ComparisonBranchHighlights {
  topRevenue: ComparisonBranch | null;
  mostEfficient: { branch: ComparisonBranch; marginPct: number; netProfit: number } | null;
  topMembers: ComparisonBranch | null;
  capacityLeader: { branch: ComparisonBranch; occupancyPct: number } | null;
}

export interface AdminGymsComparisonQueryTenantScope {
  tenantId?: string;
  branchId?: string;
  role?: string;
  userId?: string;
}
