// RESPONSIBILITY: Owns module-local branch comparison types so gyms_comparison never imports types or fixtures from sibling domains.
// DATA FLOW: Comparison fixtures/API -> gyms_comparison page/components.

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
}

export type ComparisonMetricFilter = 'all' | 'financial' | 'operations';
