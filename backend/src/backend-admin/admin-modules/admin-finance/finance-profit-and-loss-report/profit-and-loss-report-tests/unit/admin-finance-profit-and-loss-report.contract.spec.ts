// RESPONSIBILITY: Contract verification for 2 SLA routes (GET, idempotencyRequired=false), <=7 core slots, EN/HI parity, and 8-state catalog.
// FLOW: Jest -> reads host registries and module JSON contracts -> asserts 1:1 structural compliance.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ENDPOINT_SLA_REGISTRY } from '@/core/config/endpoint-sla.registry';

import { PNL_REPORT_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-tests/fixtures/admin-finance-profit-and-loss-report-mock-scenarios';

const MODULE_ROOT = join(
  process.cwd(),
  'src/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report',
);

function readJson(relPath: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(MODULE_ROOT, relPath), 'utf8')) as Record<string, unknown>;
}

describe('finance-profit-and-loss-report Contract Compliance', () => {
  it('registers strictly 2 read-only GET routes in ENDPOINT_SLA_REGISTRY without idempotency requirement', () => {
    const owned = ENDPOINT_SLA_REGISTRY.filter((e) => e.owner === 'admin-finance/finance-profit-and-loss-report');
    expect(owned.map((e) => `${e.method} ${e.path}`).sort()).toEqual([
      'GET /api/v1/admin/reports/pnl',
      'GET /api/v1/admin/reports/pnl/branch-references',
    ]);
    expect(owned.every((e) => !e.idempotencyRequired)).toBe(true);
  });

  it('keeps <=7 core slots, zero emitted events, EN/HI locale parity, and 8-state catalog', () => {
    const manifest = readJson('contracts/required-core-contracts.json');
    expect(manifest['emittedEvents']).toEqual([]);
    expect((manifest['consumedHostContracts'] as string[]).length).toBeLessThanOrEqual(7);

    const enMsg = readJson('profit-and-loss-report-locales/en/admin-finance-profit-and-loss-report-messages.json')['messages'] as Record<string, Record<string, string>>;
    const hiMsg = readJson('profit-and-loss-report-locales/hi/admin-finance-profit-and-loss-report-messages.json')['messages'] as Record<string, Record<string, string>>;
    const enErr = readJson('profit-and-loss-report-locales/en/admin-finance-profit-and-loss-report-errors.json')['errors'] as Record<string, Record<string, string>>;
    const hiErr = readJson('profit-and-loss-report-locales/hi/admin-finance-profit-and-loss-report-errors.json')['errors'] as Record<string, Record<string, string>>;
    expect(Object.keys(enMsg['finance_profit_and_loss_report'] ?? {}).sort()).toEqual(Object.keys(hiMsg['finance_profit_and_loss_report'] ?? {}).sort());
    expect(Object.keys(enErr['finance_profit_and_loss_report'] ?? {}).sort()).toEqual(Object.keys(hiErr['finance_profit_and_loss_report'] ?? {}).sort());
    expect(Object.keys(PNL_REPORT_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE', 'EMPTY', 'FORBIDDEN', 'NOT_FOUND', 'SERVER_500', 'TIMEOUT', 'UNAUTHORIZED', 'VALIDATION_ERROR',
    ]);
  });
});
