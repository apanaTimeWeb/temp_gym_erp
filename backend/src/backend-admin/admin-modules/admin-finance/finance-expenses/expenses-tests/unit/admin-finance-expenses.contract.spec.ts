// RESPONSIBILITY: Contract verification for SLA registry routes, EN/HI locale parity, core budget, and 8-state catalog.
// FLOW: Jest -> reads host registries and module JSON contracts -> asserts 1:1 structural compliance.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ENDPOINT_SLA_REGISTRY } from '@/core/config/endpoint-sla.registry';

import { EXPENSES_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-tests/fixtures/admin-finance-expenses-mock-scenarios';

const MODULE_ROOT = join(
  process.cwd(),
  'src/backend-admin/admin-modules/admin-finance/finance-expenses',
);

function readJson(relPath: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(MODULE_ROOT, relPath), 'utf8')) as Record<string, unknown>;
}

describe('finance-expenses Contract Compliance', () => {
  it('registers strictly 2 owned GET endpoints in ENDPOINT_SLA_REGISTRY without hijacking /payments or /summary', () => {
    const owned = ENDPOINT_SLA_REGISTRY.filter((e) => e.owner === 'admin-finance/finance-expenses');
    expect(owned.map((e) => `${e.method} ${e.path}`).sort()).toEqual([
      'GET /api/v1/admin/finance/expenses',
      'GET /api/v1/admin/finance/expenses/fetchExpenses',
    ]);
    expect(owned.every((e) => !e.idempotencyRequired)).toBe(true);
  });

  it('maintains 1:1 EN/HI locale key parity for messages and errors', () => {
    const enMsg = readJson('expenses-locales/en/admin-finance-expenses-messages.json')['messages'] as Record<string, Record<string, string>>;
    const hiMsg = readJson('expenses-locales/hi/admin-finance-expenses-messages.json')['messages'] as Record<string, Record<string, string>>;
    const enErr = readJson('expenses-locales/en/admin-finance-expenses-errors.json')['errors'] as Record<string, Record<string, string>>;
    const hiErr = readJson('expenses-locales/hi/admin-finance-expenses-errors.json')['errors'] as Record<string, Record<string, string>>;
    expect(Object.keys(enMsg['finance_expenses'] ?? {}).sort()).toEqual(Object.keys(hiMsg['finance_expenses'] ?? {}).sort());
    expect(Object.keys(enErr['finance_expenses'] ?? {}).sort()).toEqual(Object.keys(hiErr['finance_expenses'] ?? {}).sort());
  });

  it('stays within 7-slot host dependency budget and exposes complete 8-state mock catalog', () => {
    const manifest = readJson('contracts/required-core-contracts.json');
    const slots = manifest['consumedHostContracts'] as string[];
    expect(slots.length).toBeLessThanOrEqual(7);
    expect(slots).toEqual(['TenantContextService', 'TenantDataSourceManagerService', 'RedisCacheService']);
    expect(Object.keys(EXPENSES_MOCK_SCENARIOS).sort()).toEqual([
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
