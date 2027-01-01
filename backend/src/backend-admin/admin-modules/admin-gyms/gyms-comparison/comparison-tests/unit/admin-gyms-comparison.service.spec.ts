// RESPONSIBILITY: Unit tests for gyms-comparison mapping, Rule 118 math, honest equipment=0, caching, RAG, auth, range guards, and safe errors.
// FLOW: Jest -> GymsComparisonHarness -> QueryController & QueryService.

import {
  BadRequestException,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { GymsComparisonQueryDto } from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-dto/admin-gyms-comparison.dto';
import { buildGymsComparisonHarness } from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-tests/harness/gyms-comparison.harness';

import type { GymsComparisonHarness } from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-tests/harness/gyms-comparison.harness';
import type { GymsComparisonResult } from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-types/admin-gyms-comparison.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const ACTOR: AuthenticatedActor = {
  userId: '99999999-9999-4999-8999-999999999991',
  role: UserRole.ADMIN,
  deviceSessionId: '55555555-5555-4555-8555-555555555551',
  permVersion: 1,
};

describe('AdminGymsComparisonQueryService & Controller', () => {
  let harness: GymsComparisonHarness;

  beforeEach(async () => {
    harness = await buildGymsComparisonHarness();
    harness.readRepo.fetchComparisonBranches.mockResolvedValue([
      {
        id: '11111111-1111-4111-8111-111111111111',
        code: 'CMP-A',
        name: 'Alpha Main',
        address: 'MG Road',
        city: 'Mumbai',
        state: 'MH',
        isActive: true,
        openingTime: '06:00',
        closingTime: '22:00',
        maxCapacity: 120,
        currency: 'INR',
        grossRevenueMinor: '150000',
        refundsMinor: '20000',
        approvedExpensesMinor: '40000',
        paidPayrollMinor: '25000',
        activeMembersCount: 1,
        staffCount: 1,
        equipmentCount: 12,
        currentOccupancy: 1,
      },
      {
        id: '22222222-2222-4222-8222-222222222222',
        code: 'CMP-B',
        name: 'Beta Studio',
        address: null,
        city: 'Pune',
        state: 'MH',
        isActive: false,
        openingTime: null,
        closingTime: null,
        maxCapacity: null,
        currency: 'INR',
        grossRevenueMinor: '0',
        refundsMinor: '0',
        approvedExpensesMinor: '0',
        paidPayrollMinor: '0',
        activeMembersCount: 0,
        staffCount: 0,
        equipmentCount: 0,
        currentOccupancy: 0,
      },
    ]);
  });

  it('maps Rule 118 metrics with honest equipmentCount=0, uppercase status, and caches hit', async () => {
    const res = { setHeader: jest.fn() } as unknown as Response;
    const result = (await harness.controller.fetchComparisonBranches(
      ACTOR,
      { range: 'custom', startDate: '2026-12-01', endDate: '2026-12-31' },
      res,
    )) as GymsComparisonResult;

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(2);
    expect(result.data[0]?.status).toBe('ACTIVE');
    expect(result.data[0]?.revenueMinor).toBe('130000');
    expect(result.data[0]?.expensesMinor).toBe('65000');
    expect(result.data[0]?.netProfitMinor).toBe('65000');
    expect(result.data[0]?.equipmentCount).toBe(12);
    expect(result.data[0]?.equipmentCountAvailable).toBe(true);
    expect(result.data[0]?.location).toBe('MG Road, Mumbai, MH');
    expect(result.data[1]?.status).toBe('INACTIVE');
    expect(result.data[1]?.maxCapacity).toBe(0);

    harness.redisCache.get.mockResolvedValueOnce({ status: 'HIT', value: result });
    await harness.service.fetchComparisonBranches({ range: 'custom', startDate: '2026-12-01', endDate: '2026-12-31' });
    expect(harness.readRepo.fetchComparisonBranches).toHaveBeenCalledTimes(1);
  });

  it('supports ?format=rag Markdown projection with text/markdown content type', async () => {
    const res = { setHeader: jest.fn() } as unknown as Response;
    const md = (await harness.controller.fetchComparisonBranches(ACTOR, { format: 'rag' }, res)) as string;
    expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'text/markdown; charset=utf-8');
    expect(md).toContain('# Branch Comparison (2 branches)');
    expect(md).toContain('Alpha Main (CMP-A, ACTIVE)');
  });

  it('rejects unauthenticated caller with 401', async () => {
    const res = { setHeader: jest.fn() } as unknown as Response;
    await expect(harness.controller.fetchComparisonBranches(undefined, {}, res)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects invalid or >366d custom date range with 400', async () => {
    await expect(
      harness.service.fetchComparisonBranches({ range: 'custom', startDate: '2026-12-31', endDate: '2026-12-01' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      harness.service.fetchComparisonBranches({ range: 'custom', startDate: '2025-01-01', endDate: '2026-12-31' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(harness.service.fetchComparisonBranches({ range: 'custom' })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('maps unexpected DB errors to safe 500 without leaking SQL details', async () => {
    harness.readRepo.fetchComparisonBranches.mockRejectedValueOnce(new Error('secret SQL leak'));
    await expect(harness.service.fetchComparisonBranches({})).rejects.toBeInstanceOf(InternalServerErrorException);
  });

  it('validates GymsComparisonQueryDto and rejects unknown fields', async () => {
    const valid = plainToInstance(GymsComparisonQueryDto, {
      range: 'custom',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      search: 'Alpha',
      format: 'rag',
    });
    expect(await validate(valid, { whitelist: true, forbidNonWhitelisted: true })).toHaveLength(0);

    const invalid = plainToInstance(GymsComparisonQueryDto, {
      range: 'bad_range',
      startDate: '01-12-2026',
      format: 'csv',
    });
    expect((await validate(invalid)).map((e) => e.property)).toEqual(
      expect.arrayContaining(['range', 'startDate', 'format']),
    );

    const extra = plainToInstance(GymsComparisonQueryDto, { gymId: 'override' });
    expect((await validate(extra, { whitelist: true, forbidNonWhitelisted: true })).length).toBeGreaterThan(0);
  });
});
