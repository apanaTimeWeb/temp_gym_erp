// RESPONSIBILITY: Contract verification for SLA route, EVENT_REGISTRY entry, EN/HI locale parity, core budget, and 8-state catalog.
// FLOW: Jest -> reads host registries and module JSON contracts -> asserts 1:1 structural compliance.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ENDPOINT_SLA_REGISTRY } from '@/core/config/endpoint-sla.registry';
import { EVENT_REGISTRY, isValidEventName } from '@/core/event-registry.constants';

import { SALARY_ADVANCE_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-tests/fixtures/admin-finance-salary-advance-management-mock-scenarios';

const MODULE_ROOT = join(
  process.cwd(),
  'src/backend-admin/admin-modules/admin-finance/finance-salary-advance-management',
);

function readJson(relPath: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(MODULE_ROOT, relPath), 'utf8')) as Record<string, unknown>;
}

describe('finance-salary-advance-management Contract Compliance', () => {
  it('registers strictly 1 idempotent POST route in ENDPOINT_SLA_REGISTRY', () => {
    const owned = ENDPOINT_SLA_REGISTRY.filter((e) => e.owner === 'admin-finance/finance-salary-advance-management');
    expect(owned.map((e) => `${e.method} ${e.path}`)).toEqual(['POST /api/v1/admin/hr/advances']);
    expect(owned[0]?.idempotencyRequired).toBe(true);
  });

  it('registers FINANCE.ADVANCE.CREATED in global EVENT_REGISTRY', () => {
    const manifest = readJson('contracts/required-core-contracts.json');
    const emitted = manifest['emittedEvents'] as string[];
    const globalEvents = new Set<string>(Object.values(EVENT_REGISTRY.ADMIN));
    expect(emitted).toEqual(['FINANCE.ADVANCE.CREATED']);
    expect(emitted.every((ev) => isValidEventName(ev) && globalEvents.has(ev))).toBe(true);
  });

  it('maintains 1:1 EN/HI locale parity, <=7 core slots, and 8-state mock catalog', () => {
    const enMsg = readJson('salary-advance-management-locales/en/admin-finance-salary-advance-management-messages.json')['messages'] as Record<string, Record<string, string>>;
    const hiMsg = readJson('salary-advance-management-locales/hi/admin-finance-salary-advance-management-messages.json')['messages'] as Record<string, Record<string, string>>;
    const enErr = readJson('salary-advance-management-locales/en/admin-finance-salary-advance-management-errors.json')['errors'] as Record<string, Record<string, string>>;
    const hiErr = readJson('salary-advance-management-locales/hi/admin-finance-salary-advance-management-errors.json')['errors'] as Record<string, Record<string, string>>;
    expect(Object.keys(enMsg['finance_salary_advance_management'] ?? {}).sort()).toEqual(Object.keys(hiMsg['finance_salary_advance_management'] ?? {}).sort());
    expect(Object.keys(enErr['finance_salary_advance_management'] ?? {}).sort()).toEqual(Object.keys(hiErr['finance_salary_advance_management'] ?? {}).sort());
    const manifest = readJson('contracts/required-core-contracts.json');
    expect((manifest['consumedHostContracts'] as string[]).length).toBeLessThanOrEqual(7);
    expect(Object.keys(SALARY_ADVANCE_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE', 'EMPTY', 'FORBIDDEN', 'NOT_FOUND', 'SERVER_500', 'TIMEOUT', 'UNAUTHORIZED', 'VALIDATION_ERROR',
    ]);
  });
});
