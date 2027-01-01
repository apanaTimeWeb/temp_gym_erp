// RESPONSIBILITY: Contract tests verifying DTO validation, masking, billingCycle derivation, and 8-state catalog.
// FLOW: Jest -> class-validator / domain helpers / mock catalog.

import { HttpStatus } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import {
  buildSalesMembershipsWindow,
  deriveBillingCycle,
  escapeIlikePattern,
  maskEmail,
  maskPhone,
} from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-domain/admin-sales-memberships.domain';
import { SalesMembershipsQueryDto } from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-dto/admin-sales-memberships.dto';
import { SALES_MEMBERSHIPS_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-tests/fixtures/admin-sales-memberships-mock-scenarios';

describe('sales-memberships contract', () => {
  it('validates canonical query DTO bounds and rejects invalid values', async () => {
    const ok = plainToInstance(SalesMembershipsQueryDto, {
      page: '2',
      limit: '25',
      branchId: 'all',
      range: 'THIS_MONTH',
      membershipFilter: 'EXPIRING_SOON',
      format: 'json',
    });
    expect(await validate(ok)).toHaveLength(0);
    expect(ok.membershipFilter).toBe('expiring_soon');

    const bad = plainToInstance(SalesMembershipsQueryDto, {
      page: '0',
      limit: '500',
      branchId: 'b1',
      membershipFilter: 'frozen',
      format: 'csv',
    });
    const errors = await validate(bad);
    expect(errors.map((e) => e.property).sort()).toEqual(['branchId', 'format', 'limit', 'membershipFilter', 'page']);
  });

  it('masks PII and derives billing cycles deterministically', () => {
    expect(maskEmail('aarav@example.com')).toBe('a***@example.com');
    expect(maskPhone('+91 98765-43210')).toBe('••••••••3210');
    expect(escapeIlikePattern('50%_off\\x')).toBe('%50\\%\\_off\\\\x%');
    expect(deriveBillingCycle('2026-12-01', '2026-12-31')).toBe('MONTHLY');
    expect(deriveBillingCycle('2026-12-01', '2027-02-28')).toBe('QUARTERLY');
    expect(deriveBillingCycle('2026-12-01', '2027-11-30')).toBe('ANNUAL');
  });

  it('rejects non-whitelisted query properties and sanitizes invalid timezone passed to SQL', async () => {
    const spoofed = plainToInstance(SalesMembershipsQueryDto, {
      page: '1',
      limit: '10',
      gymId: 'spoofed',
    });
    const errors = await validate(spoofed, { whitelist: true, forbidNonWhitelisted: true });
    expect(errors.some((e) => e.property === 'gymId')).toBe(true);

    const win = buildSalesMembershipsWindow({ range: 'this_month' }, 'Invalid/Zone');
    expect(win.timezone).toBe('Asia/Kolkata');
  });

  it('covers all 8 required mock scenarios with exact HttpStatus enums', () => {
    expect(Object.keys(SALES_MEMBERSHIPS_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
    expect(SALES_MEMBERSHIPS_MOCK_SCENARIOS.ACTIVE.statusCode).toBe(HttpStatus.OK);
    expect(SALES_MEMBERSHIPS_MOCK_SCENARIOS.NOT_FOUND.statusCode).toBe(HttpStatus.NOT_FOUND);
    expect(SALES_MEMBERSHIPS_MOCK_SCENARIOS.VALIDATION_ERROR.statusCode).toBe(HttpStatus.BAD_REQUEST);
    expect(SALES_MEMBERSHIPS_MOCK_SCENARIOS.SERVER_500.statusCode).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(SALES_MEMBERSHIPS_MOCK_SCENARIOS.TIMEOUT.statusCode).toBe(HttpStatus.GATEWAY_TIMEOUT);
  });
});
