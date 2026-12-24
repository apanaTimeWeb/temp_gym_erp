import { ADMIN_REPORTS_CATALOG_LINKS } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/constants/AdminReportsCrossDomainOverviewConstants';
import type { AdminReportsCrossDomainOverviewData } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/types/AdminReportsCrossDomainOverviewTypes';

export const ADMIN_REPORTS_OVERVIEW_ACTIVE_DATA_FIXTURE: AdminReportsCrossDomainOverviewData = {
  summary: {
    currencyCode: 'INR',
    totalMonthlyCollectionsMinor: 48500000,
    collectionChangePercent: 12.4,
    activeMemberCount: 1160,
    netNewMemberCount: 118,
    avgCheckInPercent: 78.4,
    peakWindowLabel: '06:00 - 09:30 AM',
    networkHealthPercent: 94.2,
    operatingFacilityCount: 4,
  },
  monthlyTrends: [
    { month: 'Jun', revenueMinor: 38000000, expensesMinor: 19500000, profitMinor: 18500000, checkIns: 8420, newMembers: 85, netGrowth: 73 },
    { month: 'Jul', revenueMinor: 41000000, expensesMinor: 20500000, profitMinor: 20500000, checkIns: 9150, newMembers: 94, netGrowth: 79 },
    { month: 'Aug', revenueMinor: 43500000, expensesMinor: 21200000, profitMinor: 22300000, checkIns: 9680, newMembers: 102, netGrowth: 84 },
    { month: 'Sep', revenueMinor: 45000000, expensesMinor: 21800000, profitMinor: 23200000, checkIns: 10120, newMembers: 110, netGrowth: 96 },
    { month: 'Oct', revenueMinor: 47200000, expensesMinor: 22200000, profitMinor: 25000000, checkIns: 10540, newMembers: 115, netGrowth: 99 },
    { month: 'Nov', revenueMinor: 48500000, expensesMinor: 22400000, profitMinor: 26100000, checkIns: 10920, newMembers: 118, netGrowth: 107 },
  ],
  branchBenchmarks: [
    { id: '11111111-1111-4111-8111-111111111101', name: 'Andheri East', revenueMinor: 18500000, activeMembers: 420, netGrowth: 48, occupancyPercent: 78, profitMarginPercent: 54 },
    { id: '11111111-1111-4111-8111-111111111102', name: 'Bandra West', revenueMinor: 14200000, activeMembers: 340, netGrowth: 36, occupancyPercent: 72, profitMarginPercent: 51 },
    { id: '11111111-1111-4111-8111-111111111103', name: 'Powai', revenueMinor: 9800000, activeMembers: 220, netGrowth: 22, occupancyPercent: 68, profitMarginPercent: 48 },
    { id: '11111111-1111-4111-8111-111111111104', name: 'Thane', revenueMinor: 6000000, activeMembers: 180, netGrowth: 12, occupancyPercent: 54, profitMarginPercent: 45 },
  ],
};

export const ADMIN_REPORTS_OVERVIEW_EMPTY_DATA_FIXTURE: AdminReportsCrossDomainOverviewData = {
  summary: {
    currencyCode: 'INR',
    totalMonthlyCollectionsMinor: 0,
    collectionChangePercent: 0,
    activeMemberCount: 0,
    netNewMemberCount: 0,
    avgCheckInPercent: 0,
    peakWindowLabel: '00:00 - 00:00',
    networkHealthPercent: 0,
    operatingFacilityCount: 0,
  },
  monthlyTrends: [],
  branchBenchmarks: [],
};

/** Test and MSW fixture catalog referencing canonical local constants for catalog routes. */
export const ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_MOCK_FIXTURES = {
  ACTIVE_RECORDS: ADMIN_REPORTS_CATALOG_LINKS,
  EMPTY_DATA: [] as const,
  OVERVIEW_ACTIVE: ADMIN_REPORTS_OVERVIEW_ACTIVE_DATA_FIXTURE,
  OVERVIEW_EMPTY: ADMIN_REPORTS_OVERVIEW_EMPTY_DATA_FIXTURE,
} as const;
