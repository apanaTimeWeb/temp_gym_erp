// RESPONSIBILITY: Unit tests for cross-domain overview mapping, Rule 118 math, caching, RAG, auth, branch 404, and safe errors.
// FLOW: Jest -> CrossDomainHarness -> QueryController & QueryService.

import {
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { RAG_RESPONSE_METADATA_KEY } from '@/core/decorators/rag-response.decorator';
import { formatPeakWindowLabel } from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-domain/admin-reports-cross-domain-overview.domain';
import { CrossDomainOverviewQueryDto } from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-dto/admin-reports-cross-domain-overview.dto';
import { AdminReportsCrossDomainOverviewQueryController } from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-controllers/admin-reports-cross-domain-overview-query.controller';
import { buildCrossDomainHarness } from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-tests/harness/reports-cross-domain-overview.harness';

import type { CrossDomainHarness } from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-tests/harness/reports-cross-domain-overview.harness';
import type { CrossDomainOverviewResult } from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-types/admin-reports-cross-domain-overview.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const ACTOR: AuthenticatedActor = {
  userId: '99999999-9999-4999-8999-999999999991',
  role: UserRole.ADMIN,
  deviceSessionId: '55555555-5555-4555-8555-555555555551',
  permVersion: 1,
};

describe('AdminReportsCrossDomainOverviewQueryService & Controller', () => {
  let harness: CrossDomainHarness;

  beforeEach(async () => {
    harness = await buildCrossDomainHarness();
    harness.readRepo.fetchExecutiveSnapshot.mockResolvedValue({
      currencyCode: 'INR',
      currentGrossMinor: '120000',
      currentRefundsMinor: '20000',
      prevGrossMinor: '80000',
      prevRefundsMinor: '0',
      activeMemberCount: 1,
      newMembersCurrent: 1,
      cancelledSubsCurrent: 0,
      avgCheckInPercent: 50,
      peakHour: 18,
      totalFacilities: 2,
      operatingFacilities: 1,
    });
    harness.readRepo.fetchMonthlyTrends.mockResolvedValue([
      { month: '2026-12', grossMinor: '120000', refundsMinor: '20000', approvedExpensesMinor: '30000', paidPayrollMinor: '20000', checkIns: 1, newMembers: 1, cancelledSubs: 0 },
    ]);
    harness.readRepo.fetchBranchBenchmarks.mockResolvedValue([
      { id: '11111111-1111-4111-8111-111111111111', name: 'Main Hub', grossMinor: '120000', refundsMinor: '20000', approvedExpensesMinor: '30000', paidPayrollMinor: '20000', activeMembers: 1, newMembers: 1, cancelledSubs: 0, openCheckIns: 1, maxCapacity: 100 },
    ]);
  });

  it('maps executive summary, Rule 118 profit, peak window, and caches hit', async () => {
    const result = (await harness.controller.fetchOverview(ACTOR, { branchId: 'all', months: 6 })) as CrossDomainOverviewResult;

    expect(result.success).toBe(true);
    expect(result.data.summary.totalMonthlyCollectionsMinor).toBe(100000);
    expect(result.data.summary.collectionChangePercent).toBe(25);
    expect(result.data.summary.peakWindowLabel).toBe('18:00-19:00');
    expect(result.data.summary.networkHealthPercent).toBe(50);
    expect(result.data.monthlyTrends[0]).toMatchObject({ revenueMinor: 100000, expensesMinor: 50000, profitMinor: 50000 });
    expect(result.data.branchBenchmarks[0]).toMatchObject({ occupancyPercent: 1, profitMarginPercent: 50 });
    expect(harness.readRepo.existsBranch).not.toHaveBeenCalled();

    harness.redisCache.get.mockResolvedValueOnce({ status: 'HIT', value: result });
    await harness.service.fetchOverview({ branchId: 'all', months: 6 });
    expect(harness.readRepo.fetchExecutiveSnapshot).toHaveBeenCalledTimes(1);
  });

  it('handles null peak hour honestly as N/A', () => {
    expect(formatPeakWindowLabel(null)).toBe('N/A');
    expect(formatPeakWindowLabel(23)).toBe('23:00-00:00');
  });

  it('supports ?format=rag Markdown projection with @RagResponse metadata', async () => {
    const mapper = Reflect.getMetadata(
      RAG_RESPONSE_METADATA_KEY,
      AdminReportsCrossDomainOverviewQueryController.prototype.fetchOverview,
    ) as ((payload: unknown) => string) | undefined;
    expect(typeof mapper).toBe('function');
    const md = (await harness.controller.fetchOverview(ACTOR, { format: 'rag' })) as string;
    expect(md).toContain('# Cross-Domain Executive Overview (INR)');
    expect(md).toContain('Peak 18:00-19:00');
    expect(mapper?.(md)).toBe(md);
  });

  it('rejects unauthenticated caller with 401 and foreign/missing branch with 404', async () => {
    await expect(harness.controller.fetchOverview(undefined, {})).rejects.toBeInstanceOf(UnauthorizedException);
    harness.readRepo.existsBranch.mockResolvedValueOnce(false);
    await expect(harness.service.fetchOverview({ branchId: '33333333-3333-4333-8333-333333333333' })).rejects.toBeInstanceOf(NotFoundException);
  });

  it('maps unexpected DB errors to safe 500 without leaking SQL details', async () => {
    harness.readRepo.fetchExecutiveSnapshot.mockRejectedValueOnce(new Error('secret SQL leak'));
    await expect(harness.service.fetchOverview({})).rejects.toBeInstanceOf(InternalServerErrorException);
  });

  it('validates CrossDomainOverviewQueryDto bounds, UUID/all branch filter, format, and whitelisting', async () => {
    const opts = { whitelist: true, forbidNonWhitelisted: true };

    const validAll = plainToInstance(CrossDomainOverviewQueryDto, { months: '6', branchId: 'all', format: 'rag' });
    expect(await validate(validAll, opts)).toHaveLength(0);

    const validUuid = plainToInstance(CrossDomainOverviewQueryDto, {
      months: '12',
      branchId: '11111111-1111-4111-8111-111111111111',
      format: 'json',
    });
    expect(await validate(validUuid, opts)).toHaveLength(0);

    const badMonths = plainToInstance(CrossDomainOverviewQueryDto, { months: '13' });
    expect((await validate(badMonths, opts)).map((e) => e.property)).toContain('months');

    const badZeroMonths = plainToInstance(CrossDomainOverviewQueryDto, { months: '0' });
    expect((await validate(badZeroMonths, opts)).map((e) => e.property)).toContain('months');

    const badBranch = plainToInstance(CrossDomainOverviewQueryDto, { branchId: 'not-a-uuid' });
    expect((await validate(badBranch, opts)).map((e) => e.property)).toContain('branchId');

    const badFormat = plainToInstance(CrossDomainOverviewQueryDto, { format: 'csv' });
    expect((await validate(badFormat, opts)).map((e) => e.property)).toContain('format');

    const extraProp = plainToInstance(CrossDomainOverviewQueryDto, { gymId: 'spoofed' });
    expect((await validate(extraProp, opts)).some((e) => e.property === 'gymId')).toBe(true);
  });
});
