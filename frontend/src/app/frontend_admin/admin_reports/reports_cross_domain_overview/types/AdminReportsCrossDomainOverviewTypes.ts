export type AdminReportsOverviewChartTab = 'financial' | 'attendance' | 'growth';

export interface AdminReportsCrossDomainOverviewLink {
  readonly id: string;
  readonly href: string;
  readonly titleKey: string;
  readonly descriptionKey: string;
}

export interface AdminReportsMonthlyTrend {
  readonly month: string;
  readonly revenueMinor: number;
  readonly expensesMinor: number;
  readonly profitMinor: number;
  readonly checkIns: number;
  readonly newMembers: number;
  readonly netGrowth: number;
}

export interface AdminReportsBranchBenchmark {
  readonly id: string;
  readonly name: string;
  readonly revenueMinor: number;
  readonly activeMembers: number;
  readonly netGrowth: number;
  readonly occupancyPercent: number;
  readonly profitMarginPercent: number;
}

export interface AdminReportsExecutiveSummary {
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

export interface AdminReportsCrossDomainOverviewData {
  readonly summary: AdminReportsExecutiveSummary;
  readonly monthlyTrends: readonly AdminReportsMonthlyTrend[];
  readonly branchBenchmarks: readonly AdminReportsBranchBenchmark[];
}
