// RESPONSIBILITY: Regression tests verifying FE Zod schema & locale parity against live BE reports-cross-domain-overview contract.
// DATA FLOW: BE ACTIVE/EMPTY shapes → adminReportsCrossDomainOverviewSchema & EN/HI locale JSON checks.

import { describe, expect, it } from 'vitest';
import { adminReportsCrossDomainOverviewSchema } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/schemas/AdminReportsCrossDomainOverviewSchemas';
import { ADMIN_REPORTS_OVERVIEW_EMPTY_DATA_FIXTURE } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/mocks/fixtures/AdminReportsCrossDomainOverviewMockFixtures';
import enLocale from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/locales/admin_reports_cross_domain_overview_en.json';
import hiLocale from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/locales/admin_reports_cross_domain_overview_hi.json';

describe('admin_reports_cross_domain_overview FE↔BE contract parity', () => {
  it('accepts live BE ACTIVE shape including negative profit/growth/margin and EMPTY shape with peakWindowLabel=N/A', () => {
    const activePayload = {
      summary: {
        currencyCode: 'INR',
        totalMonthlyCollectionsMinor: 100000,
        collectionChangePercent: -12.5,
        activeMemberCount: 1,
        netNewMemberCount: -1,
        avgCheckInPercent: 50,
        peakWindowLabel: '18:00-19:00',
        networkHealthPercent: 50,
        operatingFacilityCount: 1,
      },
      monthlyTrends: [
        {
          month: '2026-12',
          revenueMinor: 100000,
          expensesMinor: 150000,
          profitMinor: -50000,
          checkIns: 1,
          newMembers: 0,
          netGrowth: -1,
        },
      ],
      branchBenchmarks: [
        {
          id: '11111111-1111-4111-8111-111111111111',
          name: 'Main Hub',
          revenueMinor: 100000,
          activeMembers: 1,
          netGrowth: -1,
          occupancyPercent: 1,
          profitMarginPercent: -50,
        },
      ],
    };

    expect(adminReportsCrossDomainOverviewSchema.parse(activePayload)).toEqual(activePayload);
    expect(ADMIN_REPORTS_OVERVIEW_EMPTY_DATA_FIXTURE.summary.peakWindowLabel).toBe('N/A');
    expect(adminReportsCrossDomainOverviewSchema.parse(ADMIN_REPORTS_OVERVIEW_EMPTY_DATA_FIXTURE)).toEqual(
      ADMIN_REPORTS_OVERVIEW_EMPTY_DATA_FIXTURE,
    );
  });

  it('rejects invalid currency codes and out-of-range occupancyPercent', () => {
    const invalidCurrency = {
      ...ADMIN_REPORTS_OVERVIEW_EMPTY_DATA_FIXTURE,
      summary: { ...ADMIN_REPORTS_OVERVIEW_EMPTY_DATA_FIXTURE.summary, currencyCode: 'inr' },
    };
    expect(adminReportsCrossDomainOverviewSchema.safeParse(invalidCurrency).success).toBe(false);

    const invalidOccupancy = {
      ...ADMIN_REPORTS_OVERVIEW_EMPTY_DATA_FIXTURE,
      branchBenchmarks: [
        {
          id: '11111111-1111-4111-8111-111111111111',
          name: 'Main Hub',
          revenueMinor: 100000,
          activeMembers: 1,
          netGrowth: 0,
          occupancyPercent: 120,
          profitMarginPercent: 10,
        },
      ],
    };
    expect(adminReportsCrossDomainOverviewSchema.safeParse(invalidOccupancy).success).toBe(false);
  });

  it('describes attendance chart accurately as member check-ins only (matching SQL subject_type=MEMBER)', () => {
    expect(enLocale.reports_cross_domain_overview.chart.attendanceTitle).toBe('Total Member Check-Ins');
    expect(enLocale.reports_cross_domain_overview.chart.attendanceTitle).not.toMatch(/staff/i);
    expect(hiLocale.reports_cross_domain_overview.chart.attendanceTitle).not.toContain('स्टाफ़');
  });
});
