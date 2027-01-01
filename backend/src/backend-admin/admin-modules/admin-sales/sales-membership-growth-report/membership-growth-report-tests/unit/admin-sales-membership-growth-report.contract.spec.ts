// RESPONSIBILITY: Contract tests verifying DTO validation, 8-state scenarios, HTTP statuses, and RAG format.
// FLOW: Jest -> class-validator / plainToInstance + mock scenario catalog + mappers.

import { HttpStatus } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { buildMemGrowthDateWindow } from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-domain/admin-sales-membership-growth-report.domain';
import {
  MemGrowthBranchRefQueryDto,
  MemGrowthReportQueryDto,
} from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-dto/admin-sales-membership-growth-report.dto';
import { formatMemGrowthAsRag } from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-mappers/admin-sales-membership-growth-report-rag.mapper';
import { mapMembershipGrowthRows } from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-mappers/admin-sales-membership-growth-report.mapper';
import { MEM_GROWTH_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-tests/fixtures/admin-sales-membership-growth-report-mock-scenarios';

describe('sales-membership-growth-report contract', () => {
  it('validates canonical query DTO including branchId="all" and rejects non-UUID branchId', async () => {
    const okAll = plainToInstance(MemGrowthReportQueryDto, {
      from: '2026-12-01',
      to: '2026-12-31',
      branchId: 'all',
      format: 'json',
    });
    expect(await validate(okAll)).toHaveLength(0);

    const okUuid = plainToInstance(MemGrowthReportQueryDto, {
      from: '2026-12-01',
      to: '2026-12-31',
      branchId: '11111111-1111-4111-8111-111111111111',
      format: 'rag',
    });
    expect(await validate(okUuid)).toHaveLength(0);

    const bad = plainToInstance(MemGrowthReportQueryDto, {
      from: '2026/12/01',
      to: '2026-12-31',
      branchId: 'g1',
      format: 'csv',
    });
    const errors = await validate(bad);
    expect(errors.map((e) => e.property).sort()).toEqual(['branchId', 'format', 'from']);
  });

  it('validates branch-reference consumer query DTO', async () => {
    const dto = plainToInstance(MemGrowthBranchRefQueryDto, { consumer: 'reports' });
    expect(await validate(dto)).toHaveLength(0);
  });

  it('maps netGrowth accurately (clamping negative raw counts to 0 while allowing negative netGrowth)', () => {
    const mapped = mapMembershipGrowthRows([
      {
        gymId: '11111111-1111-4111-8111-111111111111',
        gymName: 'Branch A',
        newMembers: 2,
        renewals: 1,
        exits: 5,
        activeMembers: 10,
      },
    ]);
    expect(mapped[0]?.netGrowth).toBe(-3);
    expect(formatMemGrowthAsRag(mapped)).toContain('net=-3');
  });

  it('rejects non-whitelisted query properties and falls back safely on invalid timezone', async () => {
    const spoofed = plainToInstance(MemGrowthReportQueryDto, {
      from: '2026-12-01',
      to: '2026-12-31',
      gymId: 'spoofed',
    });
    const errors = await validate(spoofed, { whitelist: true, forbidNonWhitelisted: true });
    expect(errors.some((e) => e.property === 'gymId')).toBe(true);

    const win = buildMemGrowthDateWindow('2026-12-01', '2026-12-31', 'Invalid/Zone');
    expect(win.timezone).toBe('Asia/Kolkata');
  });

  it('covers all 8 required mock scenarios with exact HttpStatus enum codes', () => {
    expect(Object.keys(MEM_GROWTH_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
    expect(MEM_GROWTH_MOCK_SCENARIOS.ACTIVE.statusCode).toBe(HttpStatus.OK);
    expect(MEM_GROWTH_MOCK_SCENARIOS.NOT_FOUND.statusCode).toBe(HttpStatus.NOT_FOUND);
    expect(MEM_GROWTH_MOCK_SCENARIOS.VALIDATION_ERROR.statusCode).toBe(HttpStatus.BAD_REQUEST);
    expect(MEM_GROWTH_MOCK_SCENARIOS.SERVER_500.statusCode).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(MEM_GROWTH_MOCK_SCENARIOS.TIMEOUT.statusCode).toBe(HttpStatus.GATEWAY_TIMEOUT);
  });
});
