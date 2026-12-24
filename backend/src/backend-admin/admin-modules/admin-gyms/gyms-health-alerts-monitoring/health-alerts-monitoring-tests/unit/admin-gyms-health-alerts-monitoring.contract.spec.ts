// RESPONSIBILITY: Contract verification for 3 SLA routes, EVENT_REGISTRY, EN/HI locale parity, <=7 core slots, and 8-state catalog.
// FLOW: Jest -> reads host registries and module JSON contracts -> asserts 1:1 structural compliance.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ENDPOINT_SLA_REGISTRY } from '@/core/config/endpoint-sla.registry';
import { EVENT_REGISTRY } from '@/core/event-registry.constants';

import { HEALTH_ALERTS_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-tests/fixtures/admin-gyms-health-alerts-monitoring-mock-scenarios';

const MODULE_ROOT = join(
  process.cwd(),
  'src/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring',
);

function readJson(relPath: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(MODULE_ROOT, relPath), 'utf8')) as Record<string, unknown>;
}

describe('gyms-health-alerts-monitoring Contract Compliance', () => {
  it('registers strictly 3 owned routes in ENDPOINT_SLA_REGISTRY with Rule 103 idempotency on POST only', () => {
    const owned = ENDPOINT_SLA_REGISTRY.filter((e) => e.owner === 'admin-gyms/gyms-health-alerts-monitoring');
    expect(owned.map((e) => `${e.method} ${e.path}`).sort()).toEqual([
      'GET /api/v1/admin/gym-health-alerts',
      'GET /api/v1/admin/gym-health-alerts/summary',
      'POST /api/v1/admin/gym-health-alerts/:id/dismiss',
    ]);
    expect(owned.filter((e) => e.method === 'POST').every((e) => e.idempotencyRequired)).toBe(true);
    expect(owned.filter((e) => e.method === 'GET').every((e) => !e.idempotencyRequired)).toBe(true);
  });

  it('registers GYMS.HEALTH_ALERT.DISMISSED, <=7 core slots, EN/HI locale parity, and 8-state catalog', () => {
    const manifest = readJson('contracts/required-core-contracts.json');
    expect(manifest['emittedEvents']).toEqual([EVENT_REGISTRY.ADMIN.GYMS_HEALTH_ALERT_DISMISSED]);
    expect((manifest['consumedHostContracts'] as string[]).length).toBeLessThanOrEqual(7);

    const enMsg = readJson('health-alerts-monitoring-locales/en/admin-gyms-health-alerts-monitoring-messages.json')['messages'] as Record<string, Record<string, string>>;
    const hiMsg = readJson('health-alerts-monitoring-locales/hi/admin-gyms-health-alerts-monitoring-messages.json')['messages'] as Record<string, Record<string, string>>;
    const enErr = readJson('health-alerts-monitoring-locales/en/admin-gyms-health-alerts-monitoring-errors.json')['errors'] as Record<string, Record<string, string>>;
    const hiErr = readJson('health-alerts-monitoring-locales/hi/admin-gyms-health-alerts-monitoring-errors.json')['errors'] as Record<string, Record<string, string>>;
    expect(Object.keys(enMsg['gyms_health_alerts_monitoring'] ?? {}).sort()).toEqual(Object.keys(hiMsg['gyms_health_alerts_monitoring'] ?? {}).sort());
    expect(Object.keys(enErr['gyms_health_alerts_monitoring'] ?? {}).sort()).toEqual(Object.keys(hiErr['gyms_health_alerts_monitoring'] ?? {}).sort());
    expect(Object.keys(HEALTH_ALERTS_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE', 'EMPTY', 'FORBIDDEN', 'NOT_FOUND', 'SERVER_500', 'TIMEOUT', 'UNAUTHORIZED', 'VALIDATION_ERROR',
    ]);
  });
});
