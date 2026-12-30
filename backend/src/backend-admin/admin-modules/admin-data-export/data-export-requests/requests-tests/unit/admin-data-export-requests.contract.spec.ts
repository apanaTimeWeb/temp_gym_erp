// RESPONSIBILITY: Contract verification for SLA registry, EVENT_REGISTRY, EN/HI locale parity, <=7 core slots, and 8-state mock catalog.
// FLOW: Jest -> reads host registries and module JSON contracts -> asserts 1:1 structural compliance.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ENDPOINT_SLA_REGISTRY } from '@/core/config/endpoint-sla.registry';
import { EVENT_REGISTRY } from '@/core/event-registry.constants';

import { DATA_EXPORT_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-tests/fixtures/admin-data-export-requests-mock-scenarios';

const MODULE_ROOT = join(
  process.cwd(),
  'src/backend-admin/admin-modules/admin-data-export/data-export-requests',
);

function readJson(relPath: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(MODULE_ROOT, relPath), 'utf8')) as Record<string, unknown>;
}

describe('data-export-requests Contract Compliance', () => {
  it('registers strictly 2 owned routes in ENDPOINT_SLA_REGISTRY with Rule 103 idempotency on POST only', () => {
    const owned = ENDPOINT_SLA_REGISTRY.filter((e) => e.owner === 'admin-data-export/data-export-requests');
    expect(owned.map((e) => `${e.method} ${e.path}`).sort()).toEqual([
      'GET /api/v1/admin/data-export/branches',
      'POST /api/v1/admin/data-export/requests',
    ]);
    const postRoute = owned.find((e) => e.method === 'POST');
    const getRoute = owned.find((e) => e.method === 'GET');
    expect(postRoute?.idempotencyRequired).toBe(true);
    expect(postRoute?.tier).toBe('TIER_4_ASYNC_BACKGROUND');
    expect(getRoute?.idempotencyRequired).toBe(false);
  });

  it('registers EXPORT.DATA.REQUESTED, <=7 core slots, EN/HI locale parity, and 8-state catalog', () => {
    const manifest = readJson('contracts/required-core-contracts.json');
    expect(manifest['emittedEvents']).toEqual([EVENT_REGISTRY.ADMIN.EXPORT_DATA_REQUESTED]);
    expect((manifest['consumedHostContracts'] as string[]).length).toBeLessThanOrEqual(7);

    const enMsg = readJson('requests-locales/en/admin-data-export-requests-messages.json')['messages'] as Record<string, Record<string, string>>;
    const hiMsg = readJson('requests-locales/hi/admin-data-export-requests-messages.json')['messages'] as Record<string, Record<string, string>>;
    const enErr = readJson('requests-locales/en/admin-data-export-requests-errors.json')['errors'] as Record<string, Record<string, string>>;
    const hiErr = readJson('requests-locales/hi/admin-data-export-requests-errors.json')['errors'] as Record<string, Record<string, string>>;
    expect(Object.keys(enMsg['data_export_requests'] ?? {}).sort()).toEqual(Object.keys(hiMsg['data_export_requests'] ?? {}).sort());
    expect(Object.keys(enErr['data_export_requests'] ?? {}).sort()).toEqual(Object.keys(hiErr['data_export_requests'] ?? {}).sort());
    expect(Object.keys(DATA_EXPORT_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE', 'EMPTY', 'FORBIDDEN', 'NOT_FOUND', 'SERVER_500', 'TIMEOUT', 'UNAUTHORIZED', 'VALIDATION_ERROR',
    ]);
  });
});
