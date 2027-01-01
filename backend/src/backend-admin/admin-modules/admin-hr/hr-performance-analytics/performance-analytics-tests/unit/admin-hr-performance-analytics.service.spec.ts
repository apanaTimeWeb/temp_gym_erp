// RESPONSIBILITY: Unit tests for hr-performance-analytics mapping, honest unavailable flags, caching, RAG, auth, branch 404, and safe errors.
// FLOW: Jest -> HrPerfHarness -> QueryController & QueryService.

import {
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { RAG_RESPONSE_METADATA_KEY } from '@/core/decorators/rag-response.decorator';
import { UserRole } from '@/core/constants/auth.roles.constants';

import { buildHrPerfWindow } from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-domain/admin-hr-performance-analytics.domain';
import { HrPerformanceQueryDto } from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-dto/admin-hr-performance-analytics.dto';
import { buildHrPerfHarness } from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-tests/harness/hr-performance-analytics.harness';

import type { HrPerfHarness } from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-tests/harness/hr-performance-analytics.harness';
import type { HrPerfResult } from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-types/admin-hr-performance-analytics.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import { AdminHrPerformanceAnalyticsQueryController } from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-controllers/admin-hr-performance-analytics-query.controller';

const ACTOR: AuthenticatedActor = {
  userId: '99999999-9999-4999-8999-999999999991',
  role: UserRole.ADMIN,
  deviceSessionId: '55555555-5555-4555-8555-555555555551',
  permVersion: 1,
};

describe('AdminHrPerformanceAnalyticsQueryService & Controller', () => {
  let harness: HrPerfHarness;

  beforeEach(async () => {
    harness = await buildHrPerfHarness();
    harness.readRepo.fetchStaffPerformance.mockResolvedValue([
      {
        id: '44444444-4444-4444-8444-444444444441',
        name: 'Coach Star',
        role: 'TRAINER',
        branchName: 'Main Studio',
        sessionsTaken: 2,
        ptAssignmentsCount: 1,
        membersAdded: 3,
        attendanceLogsCount: 1,
        attendancePct: 100,
        ratingCount: 2,
        avgRating: 4.5,
      },
      {
        id: '44444444-4444-4444-8444-444444444442',
        name: 'Coach Junior',
        role: 'TRAINER',
        branchName: 'Main Studio',
        sessionsTaken: 0,
        ptAssignmentsCount: 0,
        membersAdded: 0,
        attendanceLogsCount: 1,
        attendancePct: 0,
        ratingCount: 0,
        avgRating: 0,
      },
      {
        id: '44444444-4444-4444-8444-444444444443',
        name: 'Coach New',
        role: 'TRAINER',
        branchName: 'Main Studio',
        sessionsTaken: 0,
        ptAssignmentsCount: 0,
        membersAdded: 1,
        attendanceLogsCount: 0,
        attendancePct: 0,
        ratingCount: 0,
        avgRating: 0,
      },
    ]);
  });

  it('computes honest performance metrics without fake rating/membersAdded and caches hit', async () => {
    const result = (await harness.controller.fetchStaffPerformance(
      ACTOR,
      { branchId: 'all', period: 'THIS_MONTH' },
    )) as HrPerfResult;

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(3);
    expect(result.data[0]?.status).toBe('EXCELLENT');
    expect(result.data[0]?.rating).toBe(4.5);
    expect(result.data[0]?.ratingCount).toBe(2);
    expect(result.data[0]?.ratingAvailable).toBe(true);
    expect(result.data[0]?.membersAdded).toBe(3);
    expect(result.data[0]?.membersAddedAvailable).toBe(true);
    expect(result.data[1]?.rating).toBe(0);
    expect(result.data[1]?.ratingAvailable).toBe(false);
    expect(result.data[1]?.status).toBe('POOR');
    expect(result.data[2]?.status).toBe('AVERAGE');
    expect(harness.readRepo.existsBranch).not.toHaveBeenCalled();

    harness.redisCache.get.mockResolvedValueOnce({ status: 'HIT', value: result });
    await harness.service.fetchStaffPerformance({ branchId: 'all', period: 'THIS_MONTH' });
    expect(harness.readRepo.fetchStaffPerformance).toHaveBeenCalledTimes(1);

    await harness.service.fetchStaffPerformance({ branchId: 'all', period: 'THIS_MONTH', search: 'Coach SecretName' });
    const lastCacheArg = String(harness.redisCache.buildKey.mock.calls.at(-1)?.[2] ?? '');
    expect(lastCacheArg).not.toContain('SecretName');
  });

  it('resolves THIS_MONTH, LAST_MONTH, and THIS_QUARTER deterministically', () => {
    const now = new Date('2026-12-15T10:00:00Z');
    expect(buildHrPerfWindow('THIS_MONTH', 'Asia/Kolkata', now)).toMatchObject({ startDate: '2026-12-01', endDate: '2026-12-31' });
    expect(buildHrPerfWindow('LAST_MONTH', 'Asia/Kolkata', now)).toMatchObject({ startDate: '2026-11-01', endDate: '2026-11-30' });
    expect(buildHrPerfWindow('THIS_QUARTER', 'Asia/Kolkata', now)).toMatchObject({ startDate: '2026-10-01', endDate: '2026-12-31' });
  });

  it('supports ?format=rag Markdown projection via @RagResponse decorator', async () => {
    const md = (await harness.controller.fetchStaffPerformance(ACTOR, { format: 'rag' })) as string;
    expect(Reflect.getMetadata(RAG_RESPONSE_METADATA_KEY, AdminHrPerformanceAnalyticsQueryController.prototype.fetchStaffPerformance)).toBeDefined();
    expect(md).toContain('# Staff Performance Analytics (3 staff)');
    expect(md).toContain('rating=4.5/5(n=2) membersAdded=3');
    expect(md).toContain('rating=N/A membersAdded=0');
  });

  it('rejects unauthenticated caller with 401 and foreign/missing branch with 404', async () => {
    await expect(harness.controller.fetchStaffPerformance(undefined, {})).rejects.toBeInstanceOf(UnauthorizedException);
    harness.readRepo.existsBranch.mockResolvedValueOnce(false);
    await expect(
      harness.service.fetchStaffPerformance({ branchId: '33333333-3333-4333-8333-333333333333' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('maps unexpected DB errors to safe 500 without leaking SQL details', async () => {
    harness.readRepo.fetchStaffPerformance.mockRejectedValueOnce(new Error('secret SQL leak'));
    await expect(harness.service.fetchStaffPerformance({})).rejects.toBeInstanceOf(InternalServerErrorException);
  });

  it('validates HrPerformanceQueryDto with class-validator whitelist and forbidNonWhitelisted', async () => {
    const opts = { whitelist: true, forbidNonWhitelisted: true };

    const validAll = plainToInstance(HrPerformanceQueryDto, {
      period: 'THIS_MONTH',
      branchId: 'all',
      search: ' Coach ',
      sortKey: 'sessionsTaken',
      sortDir: 'desc',
      format: 'rag',
    });
    expect(validAll.search).toBe('Coach');
    expect(await validate(validAll, opts)).toHaveLength(0);

    const validUuid = plainToInstance(HrPerformanceQueryDto, {
      branchId: '33333333-3333-4333-8333-333333333333',
    });
    expect(await validate(validUuid, opts)).toHaveLength(0);

    const invalid = plainToInstance(HrPerformanceQueryDto, {
      period: 'ALL_TIME',
      branchId: 'not-a-uuid',
      sortKey: 'salary',
      sortDir: 'up',
      format: 'csv',
      extraProp: 'nope',
    });
    const errors = await validate(invalid, opts);
    expect(errors.map((e) => e.property).sort()).toEqual(['branchId', 'extraProp', 'format', 'period', 'sortDir', 'sortKey']);
  });
});
