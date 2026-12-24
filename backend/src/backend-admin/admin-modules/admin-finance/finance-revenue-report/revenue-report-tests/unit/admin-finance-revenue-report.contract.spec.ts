// RESPONSIBILITY: Contract verification for 2 SLA routes (GET, idempotencyRequired=false), <=7 core slots, EN/HI parity, and 8-state catalog.
// FLOW: Jest -> reads host registries and module JSON contracts -> asserts 1:1 structural compliance.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ENDPOINT_SLA_REGISTRY } from '@/core/config/endpoint-sla.registry';

import { REVENUE_REPORT_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-tests/fixtures/admin-finance-revenue-report-mock-scenarios';

const MODULE_ROOT = join(
  process.cwd(),
  'src/backend-admin/admin-modules/admin-finance/finance-revenue-report',
);

function readJson(relPath: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(MODULE_ROOT, relPath), 'utf8')) as Record<string, unknown>;
}

describe('finance-revenue-report Contract Compliance', () => {
  it('registers strictly 2 read-only GET routes in ENDPOINT_SLA_REGISTRY without idempotency requirement', () => {
    const owned = ENDPOINT_SLA_REGISTRY.filter((e) => e.owner === 'admin-finance/finance-revenue-report');
    expect(owned.map((e) => `${e.method} ${e.path}`).sort()).toEqual([
      'GET /api/v1/admin/reports/revenue',
      'GET /api/v1/admin/reports/revenue/branch-references',
    ]);
    expect(owned.every((e) => !e.idempotencyRequired)).toBe(true);
  });

  it('keeps <=7 core slots, zero emitted events, EN/HI locale parity, and 8-state catalog', () => {
    const manifest = readJson('contracts/required-core-contracts.json');
    expect(manifest['emittedEvents']).toEqual([]);
    expect((manifest['consumedHostContracts'] as string[]).length).toBeLessThanOrEqual(7);

    const enMsg = readJson('revenue-report-locales/en/admin-finance-revenue-report-messages.json')['messages'] as Record<string, Record<string, string>>;
    const hiMsg = readJson('revenue-report-locales/hi/admin-finance-revenue-report-messages.json')['messages'] as Record<string, Record<string, string>>;
    const enErr = readJson('revenue-report-locales/en/admin-finance-revenue-report-errors.json')['errors'] as Record<string, Record<string, string>>;
    const hiErr = readJson('revenue-report-locales/hi/admin-finance-revenue-report-errors.json')['errors'] as Record<string, Record<string, string>>;
    expect(Object.keys(enMsg['finance_revenue_report'] ?? {}).sort()).toEqual(Object.keys(hiMsg['finance_revenue_report'] ?? {}).sort());
    expect(Object.keys(enErr['finance_revenue_report'] ?? {}).sort()).toEqual(Object.keys(hiErr['finance_revenue_report'] ?? {}).sort());
    expect(Object.keys(REVENUE_REPORT_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE', 'EMPTY', 'FORBIDDEN', 'NOT_FOUND', 'SERVER_500', 'TIMEOUT', 'UNAUTHORIZED', 'VALIDATION_ERROR',
    ]);
  });
});
