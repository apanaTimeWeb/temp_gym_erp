// RESPONSIBILITY: Contract tests verifying DTO validation, masking, LIKE escaping, and 8-state catalog.
// FLOW: Jest -> class-validator / domain helpers / mock catalog.

import { HttpStatus } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import {
  buildSalesStoreWindow,
  escapeIlikePattern,
  maskPhone,
} from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-domain/admin-sales-store-sales.domain';
import { SalesStoreOrdersQueryDto } from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-dto/admin-sales-store-sales.dto';
import { SALES_STORE_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-tests/fixtures/admin-sales-store-sales-mock-scenarios';

describe('sales-store-sales contract', () => {
  it('validates query DTO bounds and rejects invalid values', async () => {
    const ok = plainToInstance(SalesStoreOrdersQueryDto, { page: '1', limit: '20', branchId: 'all', range: 'THIS_MONTH', format: 'rag' });
    expect(await validate(ok)).toHaveLength(0);

    const bad = plainToInstance(SalesStoreOrdersQueryDto, { page: '0', limit: '101', branchId: 'b1', format: 'csv' });
    expect((await validate(bad)).map((e) => e.property).sort()).toEqual(['branchId', 'format', 'limit', 'page']);
  });

  it('masks customer phone and escapes LIKE wildcards', () => {
    expect(maskPhone('9876543210')).toBe('••••••3210');
    expect(escapeIlikePattern('100%_whey\\x')).toBe('%100\\%\\_whey\\\\x%');
  });

  it('rejects non-whitelisted query properties and sanitizes invalid timezone passed to SQL', async () => {
    const spoofed = plainToInstance(SalesStoreOrdersQueryDto, { page: '1', limit: '10', gymId: 'spoofed' });
    const errors = await validate(spoofed, { whitelist: true, forbidNonWhitelisted: true });
    expect(errors.some((e) => e.property === 'gymId')).toBe(true);

    const win = buildSalesStoreWindow({ range: 'custom', startDate: '2026-12-01', endDate: '2026-12-31' }, 'Invalid/Zone');
    expect(win.timezone).toBe('Asia/Kolkata');
  });

  it('covers all 8 required mock scenarios with exact HttpStatus enums', () => {
    expect(Object.keys(SALES_STORE_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
    expect(SALES_STORE_MOCK_SCENARIOS.ACTIVE.statusCode).toBe(HttpStatus.OK);
    expect(SALES_STORE_MOCK_SCENARIOS.NOT_FOUND.statusCode).toBe(HttpStatus.NOT_FOUND);
    expect(SALES_STORE_MOCK_SCENARIOS.VALIDATION_ERROR.statusCode).toBe(HttpStatus.BAD_REQUEST);
    expect(SALES_STORE_MOCK_SCENARIOS.SERVER_500.statusCode).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(SALES_STORE_MOCK_SCENARIOS.TIMEOUT.statusCode).toBe(HttpStatus.GATEWAY_TIMEOUT);
  });
});
