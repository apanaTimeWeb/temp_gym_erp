// RESPONSIBILITY: Contract verification for 1 SLA route (GET, idempotencyRequired=false), <=7 core slots, EN/HI parity, and 8-state catalog.
// FLOW: Jest -> reads host registries and module JSON contracts -> asserts 1:1 structural compliance.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ENDPOINT_SLA_REGISTRY } from '@/core/config/endpoint-sla.registry';

import { BRANCH_PNL_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-tests/fixtures/admin-finance-branch-profit-and-loss-mock-scenarios';

const MODULE_ROOT = join(
  process.cwd(),
  'src/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss',
);

function readJson(relPath: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(MODULE_ROOT, relPath), 'utf8')) as Record<string, unknown>;
}

describe('finance-branch-profit-and-loss Contract Compliance', () => {
  it('registers strictly 1 read-only GET route in ENDPOINT_SLA_REGISTRY without idempotency requirement', () => {
    const owned = ENDPOINT_SLA_REGISTRY.filter((e) => e.owner === 'admin-finance/finance-branch-profit-and-loss');
    expect(owned.map((e) => `${e.method} ${e.path}`)).toEqual([
      'GET /api/v1/admin/finance/branch-pnl',
    ]);
    expect(owned[0]?.idempotencyRequired).toBe(false);
  });

  it('keeps <=7 core slots, zero emitted events, EN/HI locale parity, and 8-state catalog', () => {
    const manifest = readJson('contracts/required-core-contracts.json');
    expect(manifest['emittedEvents']).toEqual([]);
    expect((manifest['consumedHostContracts'] as string[]).length).toBeLessThanOrEqual(7);

    const enMsg = readJson('branch-profit-and-loss-locales/en/admin-finance-branch-profit-and-loss-messages.json')['messages'] as Record<string, Record<string, string>>;
    const hiMsg = readJson('branch-profit-and-loss-locales/hi/admin-finance-branch-profit-and-loss-messages.json')['messages'] as Record<string, Record<string, string>>;
    const enErr = readJson('branch-profit-and-loss-locales/en/admin-finance-branch-profit-and-loss-errors.json')['errors'] as Record<string, Record<string, string>>;
    const hiErr = readJson('branch-profit-and-loss-locales/hi/admin-finance-branch-profit-and-loss-errors.json')['errors'] as Record<string, Record<string, string>>;
    expect(Object.keys(enMsg['finance_branch_profit_and_loss'] ?? {}).sort()).toEqual(Object.keys(hiMsg['finance_branch_profit_and_loss'] ?? {}).sort());
    expect(Object.keys(enErr['finance_branch_profit_and_loss'] ?? {}).sort()).toEqual(Object.keys(hiErr['finance_branch_profit_and_loss'] ?? {}).sort());
    expect(Object.keys(BRANCH_PNL_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE', 'EMPTY', 'FORBIDDEN', 'NOT_FOUND', 'SERVER_500', 'TIMEOUT', 'UNAUTHORIZED', 'VALIDATION_ERROR',
    ]);
  });
});
