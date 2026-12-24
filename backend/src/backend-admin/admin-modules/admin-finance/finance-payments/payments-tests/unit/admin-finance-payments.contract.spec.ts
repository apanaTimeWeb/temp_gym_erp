// RESPONSIBILITY: Contract verification for SLA registry routes, EN/HI locale parity, core budget, and entity fields.
// FLOW: Jest -> reads host registries and module JSON contracts -> asserts 1:1 structural compliance.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ENDPOINT_SLA_REGISTRY } from '@/core/config/endpoint-sla.registry';

import {
  PAYMENTS_MOCK_SCENARIOS,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-tests/fixtures/admin-finance-payments-mock-scenarios';

const MODULE_ROOT = join(
  process.cwd(),
  'src/backend-admin/admin-modules/admin-finance/finance-payments',
);

function readJson(relPath: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(MODULE_ROOT, relPath), 'utf8')) as Record<string, unknown>;
}

describe('finance-payments Contract Compliance', () => {
  it('registers all 3 owned GET endpoints in ENDPOINT_SLA_REGISTRY without owning /summary', () => {
    const owned = ENDPOINT_SLA_REGISTRY.filter((e) => e.owner === 'admin-finance/finance-payments');
    expect(owned.map((e) => `${e.method} ${e.path}`).sort()).toEqual([
      'GET /api/v1/admin/finance/payments',
      'GET /api/v1/admin/finance/payments/fetchPayments',
      'GET /api/v1/admin/finance/payments/member/:memberId',
    ]);
    expect(owned.every((e) => !e.idempotencyRequired)).toBe(true);
  });

  it('maintains 1:1 EN/HI locale key parity for messages and errors', () => {
    const enMsg = readJson('payments-locales/en/admin-finance-payments-messages.json')['messages'] as Record<string, Record<string, string>>;
    const hiMsg = readJson('payments-locales/hi/admin-finance-payments-messages.json')['messages'] as Record<string, Record<string, string>>;
    const enErr = readJson('payments-locales/en/admin-finance-payments-errors.json')['errors'] as Record<string, Record<string, string>>;
    const hiErr = readJson('payments-locales/hi/admin-finance-payments-errors.json')['errors'] as Record<string, Record<string, string>>;
    expect(Object.keys(enMsg['finance_payments'] ?? {}).sort()).toEqual(Object.keys(hiMsg['finance_payments'] ?? {}).sort());
    expect(Object.keys(enErr['finance_payments'] ?? {}).sort()).toEqual(Object.keys(hiErr['finance_payments'] ?? {}).sort());
  });

  it('stays within 7-slot host dependency budget and exposes complete 8-state mock catalog', () => {
    const manifest = readJson('contracts/required-core-contracts.json');
    const slots = manifest['consumedHostContracts'] as string[];
    expect(slots.length).toBeLessThanOrEqual(7);
    expect(slots).toEqual(['TenantContextService', 'TenantDataSourceManagerService', 'RedisCacheService']);
    expect(Object.keys(PAYMENTS_MOCK_SCENARIOS).sort()).toEqual([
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
