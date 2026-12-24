// RESPONSIBILITY: Internal TENANT_DB row types and canonical API response contracts for reports-cross-domain-overview.
// FLOW: ReadRepository -> Mapper -> QueryService -> QueryController.

export interface CrossDomainWindow {
  readonly months: number;
  readonly startDate: string;
  readonly endDate: string;
  readonly currentMonthStart: string;
  readonly prevMonthStart: string;
  readonly prevMonthEnd: string;
  readonly timezone: string;
}

export interface CrossDomainSnapshotRaw {
  readonly currencyCode: string;
  readonly currentGrossMinor: string;
  readonly currentRefundsMinor: string;
  readonly prevGrossMinor: string;
  readonly prevRefundsMinor: string;
  readonly activeMemberCount: number;
  readonly newMembersCurrent: number;
  readonly cancelledSubsCurrent: number;
  readonly avgCheckInPercent: number;
  readonly peakHour: number | null;
  readonly totalFacilities: number;
  readonly operatingFacilities: number;
}

export interface CrossDomainMonthlyRaw {
  readonly month: string;
  readonly grossMinor: string;
  readonly refundsMinor: string;
  readonly approvedExpensesMinor: string;
  readonly paidPayrollMinor: string;
  readonly checkIns: number;
  readonly newMembers: number;
  readonly cancelledSubs: number;
}

export interface CrossDomainBranchRaw {
  readonly id: string;
  readonly name: string;
  readonly grossMinor: string;
  readonly refundsMinor: string;
  readonly approvedExpensesMinor: string;
  readonly paidPayrollMinor: string;
  readonly activeMembers: number;
  readonly newMembers: number;
  readonly cancelledSubs: number;
  readonly openCheckIns: number;
  readonly maxCapacity: number;
}

export interface CrossDomainMonthlyTrendView {
  readonly month: string;
  readonly revenueMinor: number;
  readonly expensesMinor: number;
  readonly profitMinor: number;
  readonly checkIns: number;
  readonly newMembers: number;
  readonly netGrowth: number;
}

export interface CrossDomainBranchBenchmarkView {
  readonly id: string;
  readonly name: string;
  readonly revenueMinor: number;
  readonly activeMembers: number;
  readonly netGrowth: number;
  readonly occupancyPercent: number;
  readonly profitMarginPercent: number;
}

export interface CrossDomainSummaryView {
  readonly currencyCode: string;
  readonly totalMonthlyCollectionsMinor: number;
  readonly collectionChangePercent: number;
  readonly activeMemberCount: number;
  readonly netNewMemberCount: number;
  readonly avgCheckInPercent: number;
  readonly peakWindowLabel: string;
  readonly networkHealthPercent: number;
  readonly operatingFacilityCount: number;
}

export interface CrossDomainOverviewDataView {
  readonly summary: CrossDomainSummaryView;
  readonly monthlyTrends: CrossDomainMonthlyTrendView[];
  readonly branchBenchmarks: CrossDomainBranchBenchmarkView[];
}

export type CrossDomainOverviewResult = {
  readonly success: true;
  readonly message: string;
  readonly data: CrossDomainOverviewDataView;
  readonly requestId: string;
};
