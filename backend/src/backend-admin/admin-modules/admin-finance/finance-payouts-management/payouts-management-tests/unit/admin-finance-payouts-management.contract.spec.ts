// RESPONSIBILITY: Contract verification for SLA registry routes, EN/HI locale parity, core budget, and 8-state catalog.
// FLOW: Jest -> reads host registries and module JSON contracts -> asserts 1:1 structural compliance.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ENDPOINT_SLA_REGISTRY } from '@/core/config/endpoint-sla.registry';

import { PAYOUTS_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-tests/fixtures/admin-finance-payouts-management-mock-scenarios';

const MODULE_ROOT = join(
  process.cwd(),
  'src/backend-admin/admin-modules/admin-finance/finance-payouts-management',
);

function readJson(relPath: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(MODULE_ROOT, relPath), 'utf8')) as Record<string, unknown>;
}

describe('finance-payouts-management Contract Compliance', () => {
  it('registers strictly 4 owned GET endpoints in ENDPOINT_SLA_REGISTRY', () => {
    const owned = ENDPOINT_SLA_REGISTRY.filter((e) => e.owner === 'admin-finance/finance-payouts-management');
    expect(owned.map((e) => `${e.method} ${e.path}`).sort()).toEqual([
      'GET /api/v1/admin/payouts',
      'GET /api/v1/admin/payouts/:id',
      'GET /api/v1/admin/payouts/kpis',
      'GET /api/v1/admin/payouts/pnl',
    ]);
    expect(owned.every((e) => !e.idempotencyRequired)).toBe(true);
  });

  it('maintains 1:1 EN/HI locale key parity for messages and errors', () => {
    const enMsg = readJson('payouts-management-locales/en/admin-finance-payouts-management-messages.json')['messages'] as Record<string, Record<string, string>>;
    const hiMsg = readJson('payouts-management-locales/hi/admin-finance-payouts-management-messages.json')['messages'] as Record<string, Record<string, string>>;
    const enErr = readJson('payouts-management-locales/en/admin-finance-payouts-management-errors.json')['errors'] as Record<string, Record<string, string>>;
    const hiErr = readJson('payouts-management-locales/hi/admin-finance-payouts-management-errors.json')['errors'] as Record<string, Record<string, string>>;
    expect(Object.keys(enMsg['finance_payouts_management'] ?? {}).sort()).toEqual(Object.keys(hiMsg['finance_payouts_management'] ?? {}).sort());
    expect(Object.keys(enErr['finance_payouts_management'] ?? {}).sort()).toEqual(Object.keys(hiErr['finance_payouts_management'] ?? {}).sort());
  });

  it('stays within 7-slot host dependency budget and exposes complete 8-state mock catalog', () => {
    const manifest = readJson('contracts/required-core-contracts.json');
    const slots = manifest['consumedHostContracts'] as string[];
    expect(slots.length).toBeLessThanOrEqual(7);
    expect(slots).toEqual(['TenantContextService', 'TenantDataSourceManagerService', 'RedisCacheService']);
    expect(Object.keys(PAYOUTS_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
  });
});
