// RESPONSIBILITY: Contract verification for 1 SLA route (GET, idempotencyRequired=false), <=7 core slots, EN/HI parity, and 8-state catalog.
// FLOW: Jest -> reads host registries and module JSON contracts -> asserts 1:1 structural compliance.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ENDPOINT_SLA_REGISTRY } from '@/core/config/endpoint-sla.registry';

import { DASHBOARD_OVERVIEW_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-tests/fixtures/admin-dashboard-overview-mock-scenarios';

const MODULE_ROOT = join(
  process.cwd(),
  'src/backend-admin/admin-modules/admin-dashboard/dashboard-overview',
);

function readJson(relPath: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(MODULE_ROOT, relPath), 'utf8')) as Record<string, unknown>;
}

describe('dashboard-overview Contract Compliance', () => {
  it('registers strictly 1 read-only GET route in ENDPOINT_SLA_REGISTRY without idempotency requirement', () => {
    const owned = ENDPOINT_SLA_REGISTRY.filter((e) => e.owner === 'admin-dashboard/dashboard-overview');
    expect(owned.map((e) => `${e.method} ${e.path}`)).toEqual([
      'GET /api/v1/admin/dashboard/fetchDashboardStats',
    ]);
    expect(owned[0]?.idempotencyRequired).toBe(false);
  });

  it('keeps <=7 core slots, zero emitted events, EN/HI locale parity, and 8-state catalog', () => {
    const manifest = readJson('contracts/required-core-contracts.json');
    expect(manifest['emittedEvents']).toEqual([]);
    expect((manifest['consumedHostContracts'] as string[]).length).toBeLessThanOrEqual(7);

    const enMsg = readJson('overview-locales/en/admin-dashboard-overview-messages.json')['messages'] as Record<string, Record<string, string>>;
    const hiMsg = readJson('overview-locales/hi/admin-dashboard-overview-messages.json')['messages'] as Record<string, Record<string, string>>;
    const enErr = readJson('overview-locales/en/admin-dashboard-overview-errors.json')['errors'] as Record<string, Record<string, string>>;
    const hiErr = readJson('overview-locales/hi/admin-dashboard-overview-errors.json')['errors'] as Record<string, Record<string, string>>;
    expect(Object.keys(enMsg['dashboard_overview'] ?? {}).sort()).toEqual(Object.keys(hiMsg['dashboard_overview'] ?? {}).sort());
    expect(Object.keys(enErr['dashboard_overview'] ?? {}).sort()).toEqual(Object.keys(hiErr['dashboard_overview'] ?? {}).sort());
    expect(Object.keys(DASHBOARD_OVERVIEW_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE', 'EMPTY', 'FORBIDDEN', 'NOT_FOUND', 'SERVER_500', 'TIMEOUT', 'UNAUTHORIZED', 'VALIDATION_ERROR',
    ]);
  });
});
