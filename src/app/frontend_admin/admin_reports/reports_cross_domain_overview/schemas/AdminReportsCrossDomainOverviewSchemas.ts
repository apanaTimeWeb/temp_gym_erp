import { z } from 'zod';

export const adminReportsMonthlyTrendSchema = z.object({
  month: z.string().min(1),
  revenueMinor: z.number().nonnegative(),
  expensesMinor: z.number().nonnegative(),
  profitMinor: z.number(),
  checkIns: z.number().int().nonnegative(),
  newMembers: z.number().int().nonnegative(),
  netGrowth: z.number().int(),
});

export const adminReportsBranchBenchmarkSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  revenueMinor: z.number().nonnegative(),
  activeMembers: z.number().int().nonnegative(),
  netGrowth: z.number().int(),
  occupancyPercent: z.number().min(0).max(100),
  profitMarginPercent: z.number().min(-100).max(100),
});

export const adminReportsExecutiveSummarySchema = z.object({
  currencyCode: z.string().min(3).max(3).default('INR'),
  totalMonthlyCollectionsMinor: z.number().nonnegative(),
  collectionChangePercent: z.number(),
  activeMemberCount: z.number().int().nonnegative(),
  netNewMemberCount: z.number().int(),
  avgCheckInPercent: z.number().min(0).max(100),
  peakWindowLabel: z.string().min(1),
  networkHealthPercent: z.number().min(0).max(100),
  operatingFacilityCount: z.number().int().nonnegative(),
});

export const adminReportsCrossDomainOverviewSchema = z.object({
  summary: adminReportsExecutiveSummarySchema,
  monthlyTrends: z.array(adminReportsMonthlyTrendSchema),
  branchBenchmarks: z.array(adminReportsBranchBenchmarkSchema),
});
