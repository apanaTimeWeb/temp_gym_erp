// RESPONSIBILITY: Contract verification for 2 SLA routes, empty event list, EN/HI locale parity, <=7 core slots, and 8-state catalog.
// FLOW: Jest -> reads host registries and module JSON contracts -> asserts 1:1 structural compliance.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ENDPOINT_SLA_REGISTRY } from '@/core/config/endpoint-sla.registry';

import { ATTENDANCE_REPORTS_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/reports-tests/fixtures/admin-attendance-reports-mock-scenarios';

const MODULE_ROOT = join(
  process.cwd(),
  'src/backend-admin/admin-modules/admin-attendance/attendance-reports',
);

function readJson(relPath: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(MODULE_ROOT, relPath), 'utf8')) as Record<string, unknown>;
}

describe('attendance-reports Contract Compliance', () => {
  it('registers strictly 2 read-only GET routes in ENDPOINT_SLA_REGISTRY', () => {
    const owned = ENDPOINT_SLA_REGISTRY.filter((e) => e.owner === 'admin-attendance/attendance-reports');
    expect(owned.map((e) => `${e.method} ${e.path}`).sort()).toEqual([
      'GET /api/v1/admin/reports/attendance',
      'GET /api/v1/admin/reports/attendance/branch-references',
    ]);
    expect(owned.every((e) => !e.idempotencyRequired)).toBe(true);
  });

  it('maintains zero emitted events, <=7 core slots, EN/HI locale parity, and 8-state mock catalog', () => {
    const manifest = readJson('contracts/required-core-contracts.json');
    expect(manifest['emittedEvents']).toEqual([]);
    expect((manifest['consumedHostContracts'] as string[]).length).toBeLessThanOrEqual(7);

    const enMsg = readJson('reports-locales/en/admin-attendance-reports-messages.json')['messages'] as Record<string, Record<string, string>>;
    const hiMsg = readJson('reports-locales/hi/admin-attendance-reports-messages.json')['messages'] as Record<string, Record<string, string>>;
    const enErr = readJson('reports-locales/en/admin-attendance-reports-errors.json')['errors'] as Record<string, Record<string, string>>;
    const hiErr = readJson('reports-locales/hi/admin-attendance-reports-errors.json')['errors'] as Record<string, Record<string, string>>;
    expect(Object.keys(enMsg['attendance_reports'] ?? {}).sort()).toEqual(Object.keys(hiMsg['attendance_reports'] ?? {}).sort());
    expect(Object.keys(enErr['attendance_reports'] ?? {}).sort()).toEqual(Object.keys(hiErr['attendance_reports'] ?? {}).sort());
    expect(Object.keys(ATTENDANCE_REPORTS_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE', 'EMPTY', 'FORBIDDEN', 'NOT_FOUND', 'SERVER_500', 'TIMEOUT', 'UNAUTHORIZED', 'VALIDATION_ERROR',
    ]);
  });
});
