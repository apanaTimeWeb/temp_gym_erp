// RESPONSIBILITY: Contract verification for SLA routes, EVENT_REGISTRY entries, EN/HI locale parity, core budget, and 8-state catalog.
// FLOW: Jest -> reads host registries and module JSON contracts -> asserts 1:1 structural compliance.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ENDPOINT_SLA_REGISTRY } from '@/core/config/endpoint-sla.registry';
import { EVENT_REGISTRY, isValidEventName } from '@/core/event-registry.constants';

import { PAYROLL_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-tests/fixtures/admin-finance-payroll-management-mock-scenarios';

const MODULE_ROOT = join(
  process.cwd(),
  'src/backend-admin/admin-modules/admin-finance/finance-payroll-management',
);

function readJson(relPath: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(MODULE_ROOT, relPath), 'utf8')) as Record<string, unknown>;
}

describe('finance-payroll-management Contract Compliance', () => {
  it('registers strictly 3 owned routes with accurate idempotency flags in ENDPOINT_SLA_REGISTRY', () => {
    const owned = ENDPOINT_SLA_REGISTRY.filter((e) => e.owner === 'admin-finance/finance-payroll-management');
    expect(owned.map((e) => `${e.method} ${e.path}`).sort()).toEqual([
      'GET /api/v1/admin/hr/payrolls',
      'PATCH /api/v1/admin/hr/payrolls/:id',
      'POST /api/v1/admin/hr/payrolls',
    ]);
    expect(owned.find((e) => e.method === 'GET')?.idempotencyRequired).toBe(false);
    expect(owned.filter((e) => e.method !== 'GET').every((e) => e.idempotencyRequired)).toBe(true);
  });

  it('registers all 3 emitted events in global EVENT_REGISTRY with 3-part names', () => {
    const manifest = readJson('contracts/required-core-contracts.json');
    const emitted = manifest['emittedEvents'] as string[];
    const globalEvents = new Set<string>(Object.values(EVENT_REGISTRY.ADMIN));
    expect(emitted.sort()).toEqual(['PAYROLL.RECORD.CREATED', 'PAYROLL.RECORD.PAID', 'PAYROLL.RECORD.UPDATED']);
    expect(emitted.every((ev) => isValidEventName(ev) && globalEvents.has(ev))).toBe(true);
  });

  it('maintains 1:1 EN/HI locale parity, <=7 core slots, and 8-state mock catalog', () => {
    const enMsg = readJson('payroll-management-locales/en/admin-finance-payroll-management-messages.json')['messages'] as Record<string, Record<string, string>>;
    const hiMsg = readJson('payroll-management-locales/hi/admin-finance-payroll-management-messages.json')['messages'] as Record<string, Record<string, string>>;
    const enErr = readJson('payroll-management-locales/en/admin-finance-payroll-management-errors.json')['errors'] as Record<string, Record<string, string>>;
    const hiErr = readJson('payroll-management-locales/hi/admin-finance-payroll-management-errors.json')['errors'] as Record<string, Record<string, string>>;
    expect(Object.keys(enMsg['finance_payroll_management'] ?? {}).sort()).toEqual(Object.keys(hiMsg['finance_payroll_management'] ?? {}).sort());
    expect(Object.keys(enErr['finance_payroll_management'] ?? {}).sort()).toEqual(Object.keys(hiErr['finance_payroll_management'] ?? {}).sort());
    const manifest = readJson('contracts/required-core-contracts.json');
    expect((manifest['consumedHostContracts'] as string[]).length).toBeLessThanOrEqual(7);
    expect(Object.keys(PAYROLL_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE', 'EMPTY', 'FORBIDDEN', 'NOT_FOUND', 'SERVER_500', 'TIMEOUT', 'UNAUTHORIZED', 'VALIDATION_ERROR',
    ]);
  });
});
