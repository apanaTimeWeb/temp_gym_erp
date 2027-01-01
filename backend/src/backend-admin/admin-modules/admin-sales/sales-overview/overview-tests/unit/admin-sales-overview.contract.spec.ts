// RESPONSIBILITY: Contract verification for SLA routes, empty event list, EN/HI locale parity, core budget, and 8-state catalog.
// FLOW: Jest -> reads host registries and module JSON contracts -> asserts 1:1 structural compliance.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { ENDPOINT_SLA_REGISTRY } from '@/core/config/endpoint-sla.registry';

import { SalesOverviewQueryDto } from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-dto/admin-sales-overview-query.dto';
import { SALES_OVERVIEW_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-tests/fixtures/admin-sales-overview-mock-scenarios';

const MODULE_ROOT = join(
  process.cwd(),
  'src/backend-admin/admin-modules/admin-sales/sales-overview',
);

function readJson(relPath: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(MODULE_ROOT, relPath), 'utf8')) as Record<string, unknown>;
}

describe('sales-overview Contract Compliance', () => {
  it('registers strictly 2 GET routes in ENDPOINT_SLA_REGISTRY without idempotency requirement', () => {
    const owned = ENDPOINT_SLA_REGISTRY.filter((e) => e.owner === 'admin-sales/sales-overview');
    expect(owned.map((e) => `${e.method} ${e.path}`).sort()).toEqual([
      'GET /api/v1/admin/sales/overview',
      'GET /api/v1/admin/sales/referral-sources',
    ]);
    expect(owned.every((e) => e.idempotencyRequired === false)).toBe(true);
  });

  it('maintains zero emitted events, <=7 core slots, EN/HI locale parity, and 8-state mock catalog', () => {
    const manifest = readJson('contracts/required-core-contracts.json');
    expect(manifest['emittedEvents']).toEqual([]);
    expect((manifest['consumedHostContracts'] as string[]).length).toBeLessThanOrEqual(7);

    const enMsg = readJson('overview-locales/en/admin-sales-overview-messages.json')['messages'] as Record<string, Record<string, string>>;
    const hiMsg = readJson('overview-locales/hi/admin-sales-overview-messages.json')['messages'] as Record<string, Record<string, string>>;
    const enErr = readJson('overview-locales/en/admin-sales-overview-errors.json')['errors'] as Record<string, Record<string, string>>;
    const hiErr = readJson('overview-locales/hi/admin-sales-overview-errors.json')['errors'] as Record<string, Record<string, string>>;
    expect(Object.keys(enMsg['sales_overview'] ?? {}).sort()).toEqual(Object.keys(hiMsg['sales_overview'] ?? {}).sort());
    expect(Object.keys(enErr['sales_overview'] ?? {}).sort()).toEqual(Object.keys(hiErr['sales_overview'] ?? {}).sort());

    expect(Object.keys(SALES_OVERVIEW_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE', 'EMPTY', 'FORBIDDEN', 'NOT_FOUND', 'SERVER_500', 'TIMEOUT', 'UNAUTHORIZED', 'VALIDATION_ERROR',
    ]);
  });

  it('validates SalesOverviewQueryDto enums, ISO dates/currency, and rejects non-whitelisted fields', async () => {
    const opts = { whitelist: true, forbidNonWhitelisted: true };
    const valid = plainToInstance(SalesOverviewQueryDto, {
      range: 'last_month',
      currency: 'inr',
      startDate: '2026-10-01',
      endDate: '2026-10-31',
    });
    expect(await validate(valid, opts)).toHaveLength(0);
    expect(valid.range).toBe('LAST_MONTH');
    expect(valid.currency).toBe('INR');

    const bad = plainToInstance(SalesOverviewQueryDto, {
      range: 'DECADE',
      currency: 'US',
      startDate: '2026/10/01',
      gymId: 'spoofed',
    });
    const props = (await validate(bad, opts)).map((e) => e.property);
    expect(props).toEqual(expect.arrayContaining(['range', 'currency', 'startDate', 'gymId']));
  });
});
