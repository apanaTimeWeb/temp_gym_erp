// RESPONSIBILITY: Contract, RBAC metadata, RAG PII masking, and pure domain boundary specs for sales-overview (Gates 3, 4, 8).
// FLOW: Jest -> verifies decorators, 8-state scenarios, RAG redaction, and date/filter helpers.

import { UserRole } from '@/core/constants/auth.roles.constants';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';

import { ManagerSalesOverviewQueryController } from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-controllers/manager-sales-overview-query.controller';
import {
  buildMonthSeries,
  escapeLikePattern,
  isValidSalesCivilDate,
  normalizeMembershipFilter,
  resolveSalesDateRange,
} from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-domain/manager-sales-overview.domain';
import {
  mapAllMembershipsToRag,
  mapMembershipReportToRag,
  mapPendingPaymentsToRag,
  mapSalesOverviewToRag,
} from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-mappers/manager-sales-overview-rag.mapper';
import {
  SALES_OVERVIEW_MOCK_SCENARIOS,
  SALES_OVERVIEW_SCENARIO_NAMES,
} from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-tests/fixtures/manager-sales-overview-mock-scenarios';
import {
  SEED_ALL_MEMBERSHIPS,
  SEED_MEMBERSHIP_REPORT,
  SEED_OVERVIEW_DATA,
  SEED_PENDING_PAYMENTS,
} from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-tests/harness/sales-overview.seed';

describe('SalesOverview contract & domain', () => {
  it('enforces @Roles(MANAGER) on the query controller and defines all 8 harness states', () => {
    const roles = Reflect.getMetadata(ROLES_METADATA_KEY, ManagerSalesOverviewQueryController) as UserRole[];
    expect(roles).toEqual([UserRole.MANAGER]);
    expect(Object.keys(SALES_OVERVIEW_MOCK_SCENARIOS)).toEqual([...SALES_OVERVIEW_SCENARIO_NAMES]);
  });

  it('normalizes membership filter labels and slug IDs cleanly', () => {
    expect(normalizeMembershipFilter('Expiring Soon')).toBe('EXPIRING_SOON');
    expect(normalizeMembershipFilter('expiring-soon')).toBe('EXPIRING_SOON');
    expect(normalizeMembershipFilter('active')).toBe('ACTIVE');
    expect(normalizeMembershipFilter('Expired')).toBe('EXPIRED');
    expect(normalizeMembershipFilter('All')).toBe('ALL');
  });

  it('flags invalid or impossible civil custom date ranges and builds bounded month series', () => {
    const invalid = resolveSalesDateRange('custom', 'Asia/Kolkata', '2026-07-01', '2026-06-01');
    expect(invalid.invalid).toBe(true);
    expect(isValidSalesCivilDate('2026-02-31')).toBe(false);
    expect(isValidSalesCivilDate('2024-02-29')).toBe(true);
    const impossible = resolveSalesDateRange('custom', 'Asia/Kolkata', '2026-02-31', '2026-03-01');
    expect(impossible.invalid).toBe(true);
    expect(buildMonthSeries('2026-04-01', '2026-06-30')).toEqual(['2026-04', '2026-05', '2026-06']);
    expect(escapeLikePattern('100%_off\\x')).toBe('100\\%\\_off\\\\x');
  });

  it('masks member phone and email PII in RAG Markdown outputs while keeping aggregates', () => {
    const overviewMd = mapSalesOverviewToRag(SEED_OVERVIEW_DATA);
    expect(overviewMd).toContain('2026-06');
    expect(overviewMd).toContain('6500000');

    const reportMd = mapMembershipReportToRag(SEED_MEMBERSHIP_REPORT);
    expect(reportMd).toContain('Annual Gold');
    expect(reportMd).toContain('Refunds: 100000');

    const pendingMd = mapPendingPaymentsToRag(SEED_PENDING_PAYMENTS);
    expect(pendingMd).not.toContain('9876543210');
    expect(pendingMd).toContain('******3210');

    const allMd = mapAllMembershipsToRag(SEED_ALL_MEMBERSHIPS);
    expect(allMd).not.toContain('rahul@example.com');
    expect(allMd).not.toContain('9123456789');
    expect(allMd).toContain('r***@example.com');
  });
});
