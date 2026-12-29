// RESPONSIBILITY: Contract tests verifying DTO validation, masking, LIKE escaping, and 8-state catalog.
// FLOW: Jest -> class-validator / domain helpers / mock catalog.

import { HttpStatus } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import {
  buildSalesPendingWindow,
  escapeIlikePattern,
  maskEmail,
  maskPhone,
} from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-domain/admin-sales-pending-payments.domain';
import { SalesPendingQueryDto } from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-dto/admin-sales-pending-payments.dto';
import { SALES_PENDING_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-tests/fixtures/admin-sales-pending-payments-mock-scenarios';

describe('sales-pending-payments contract', () => {
  it('validates canonical query DTO bounds and rejects invalid inputs', async () => {
    const ok = plainToInstance(SalesPendingQueryDto, {
      page: '1',
      limit: '20',
      branchId: 'all',
      range: 'THIS_MONTH',
      format: 'json',
    });
    expect(await validate(ok)).toHaveLength(0);

    const bad = plainToInstance(SalesPendingQueryDto, {
      page: '0',
      limit: '101',
      branchId: 'b1',
      format: 'xml',
    });
    const errors = await validate(bad);
    expect(errors.map((e) => e.property).sort()).toEqual(['branchId', 'format', 'limit', 'page']);
  });

  it('masks PII and escapes LIKE wildcards', () => {
    expect(maskEmail('ravi@example.com')).toBe('r***@example.com');
    expect(maskPhone('9876543210')).toBe('••••••3210');
    expect(escapeIlikePattern('100%_due\\x')).toBe('%100\\%\\_due\\\\x%');
  });

  it('rejects non-whitelisted query properties and sanitizes invalid timezone passed to SQL', async () => {
    const spoofed = plainToInstance(SalesPendingQueryDto, {
      page: '1',
      limit: '10',
      gymId: 'spoofed',
    });
    const errors = await validate(spoofed, { whitelist: true, forbidNonWhitelisted: true });
    expect(errors.some((e) => e.property === 'gymId')).toBe(true);

    const win = buildSalesPendingWindow({ range: 'this_month' }, 'Invalid/Zone');
    expect(win.timezone).toBe('Asia/Kolkata');
  });

  it('covers all 8 required mock scenarios with exact HttpStatus enums', () => {
    expect(Object.keys(SALES_PENDING_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
    expect(SALES_PENDING_MOCK_SCENARIOS.ACTIVE.statusCode).toBe(HttpStatus.OK);
    expect(SALES_PENDING_MOCK_SCENARIOS.NOT_FOUND.statusCode).toBe(HttpStatus.NOT_FOUND);
    expect(SALES_PENDING_MOCK_SCENARIOS.VALIDATION_ERROR.statusCode).toBe(HttpStatus.BAD_REQUEST);
    expect(SALES_PENDING_MOCK_SCENARIOS.SERVER_500.statusCode).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(SALES_PENDING_MOCK_SCENARIOS.TIMEOUT.statusCode).toBe(HttpStatus.GATEWAY_TIMEOUT);
  });
});
