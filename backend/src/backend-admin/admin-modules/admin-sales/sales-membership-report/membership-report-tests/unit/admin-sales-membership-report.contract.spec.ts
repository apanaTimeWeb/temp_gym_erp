// RESPONSIBILITY: Contract tests verifying DTO validation, date presets, LIKE escaping, 8-state catalog, and BigInt clamping.
// FLOW: Jest -> class-validator / domain helpers / mappers / mock catalog.

import { HttpStatus } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import {
  buildSalesMemReportWindow,
  escapeIlikePattern,
} from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-domain/admin-sales-membership-report.domain';
import { SalesMemReportQueryDto } from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-dto/admin-sales-membership-report.dto';
import { mapSalesMembershipReport } from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-mappers/admin-sales-membership-report.mapper';
import { SALES_MEM_REPORT_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-tests/fixtures/admin-sales-membership-report-mock-scenarios';

describe('sales-membership-report contract', () => {
  it('validates canonical query DTO including branchId="all" and rejects invalid values', async () => {
    const ok = plainToInstance(SalesMemReportQueryDto, {
      branchId: 'all',
      range: 'LAST_3_MONTHS',
      search: 'Gold',
      format: 'json',
    });
    expect(await validate(ok)).toHaveLength(0);
    expect(ok.range).toBe('last_3_months');

    const bad = plainToInstance(SalesMemReportQueryDto, {
      branchId: 'b1',
      range: 'decade',
      startDate: '2026/12/01',
      format: 'pdf',
    });
    const errors = await validate(bad);
    expect(errors.map((e) => e.property).sort()).toEqual(['branchId', 'format', 'range', 'startDate']);
  });

  it('resolves tenant-timezone presets and escapes LIKE wildcards', () => {
    const now = new Date('2026-12-15T10:00:00.000Z');
    const lastMonth = buildSalesMemReportWindow({ range: 'last_month' }, 'Asia/Kolkata', now);
    expect(lastMonth.startDate).toBe('2026-11-01');
    expect(lastMonth.endDate).toBe('2026-11-30');

    const yr = buildSalesMemReportWindow({ range: 'this_year' }, 'Asia/Kolkata', now);
    expect(yr.startDate).toBe('2026-01-01');
    expect(yr.endDate).toBe('2026-12-31');

    expect(escapeIlikePattern('100%_gold\\vip')).toBe('%100\\%\\_gold\\\\vip%');
  });

  it('clamps net revenue >= 0 when finalized refunds exceed period receipts', () => {
    const out = mapSalesMembershipReport([], { refundsMinor: '50000', unattributedRefundsMinor: '50000', currencyCode: 'INR' });
    expect(out.totals.revenueMinor).toBe('0');
    expect(out.totals.refundsMinor).toBe('50000');
    expect(out.totals.currencyCode).toBe('INR');
  });

  it('rejects non-whitelisted query properties and sanitizes invalid timezone on custom range', async () => {
    const spoofed = plainToInstance(SalesMemReportQueryDto, {
      range: 'custom',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      gymId: 'spoofed',
    });
    const errors = await validate(spoofed, { whitelist: true, forbidNonWhitelisted: true });
    expect(errors.some((e) => e.property === 'gymId')).toBe(true);

    const win = buildSalesMemReportWindow({ range: 'custom', startDate: '2026-12-01', endDate: '2026-12-31' }, 'Invalid/Zone');
    expect(win.timezone).toBe('Asia/Kolkata');
  });

  it('covers all 8 required mock scenarios with exact HttpStatus enums', () => {
    expect(Object.keys(SALES_MEM_REPORT_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
    expect(SALES_MEM_REPORT_MOCK_SCENARIOS.ACTIVE.statusCode).toBe(HttpStatus.OK);
    expect(SALES_MEM_REPORT_MOCK_SCENARIOS.NOT_FOUND.statusCode).toBe(HttpStatus.NOT_FOUND);
    expect(SALES_MEM_REPORT_MOCK_SCENARIOS.VALIDATION_ERROR.statusCode).toBe(HttpStatus.BAD_REQUEST);
    expect(SALES_MEM_REPORT_MOCK_SCENARIOS.SERVER_500.statusCode).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(SALES_MEM_REPORT_MOCK_SCENARIOS.TIMEOUT.statusCode).toBe(HttpStatus.GATEWAY_TIMEOUT);
  });
});
