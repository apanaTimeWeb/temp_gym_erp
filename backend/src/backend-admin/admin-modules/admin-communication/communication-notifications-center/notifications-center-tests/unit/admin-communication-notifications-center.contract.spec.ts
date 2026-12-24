// RESPONSIBILITY: Contract verification for 3 SLA routes, 2 EVENT_REGISTRY entries, EN/HI locale parity, core budget, and 8-state catalog.
// FLOW: Jest -> reads host registries and module JSON contracts -> asserts 1:1 structural compliance.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ENDPOINT_SLA_REGISTRY } from '@/core/config/endpoint-sla.registry';
import { EVENT_REGISTRY, isValidEventName } from '@/core/event-registry.constants';

import { NOTIFICATIONS_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-tests/fixtures/admin-communication-notifications-center-mock-scenarios';

const MODULE_ROOT = join(
  process.cwd(),
  'src/backend-admin/admin-modules/admin-communication/communication-notifications-center',
);

function readJson(relPath: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(MODULE_ROOT, relPath), 'utf8')) as Record<string, unknown>;
}

describe('communication-notifications-center Contract Compliance', () => {
  it('registers strictly 3 routes in ENDPOINT_SLA_REGISTRY with idempotency on PATCH only', () => {
    const owned = ENDPOINT_SLA_REGISTRY.filter((e) => e.owner === 'admin-communication/communication-notifications-center');
    expect(owned.map((e) => `${e.method} ${e.path}`).sort()).toEqual([
      'GET /api/v1/admin/notifications',
      'PATCH /api/v1/admin/notifications/:id/read',
      'PATCH /api/v1/admin/notifications/read-all',
    ]);
    expect(owned.filter((e) => e.method === 'GET').every((e) => !e.idempotencyRequired)).toBe(true);
    expect(owned.filter((e) => e.method === 'PATCH').every((e) => e.idempotencyRequired)).toBe(true);
  });

  it('registers both COMM.NOTIFICATION.* events in global EVENT_REGISTRY', () => {
    const manifest = readJson('contracts/required-core-contracts.json');
    const emitted = manifest['emittedEvents'] as string[];
    const globalEvents = new Set<string>(Object.values(EVENT_REGISTRY.ADMIN));
    expect(emitted).toEqual(['COMM.NOTIFICATION.READ', 'COMM.NOTIFICATION.READ_ALL']);
    expect(emitted.every((ev) => isValidEventName(ev) && globalEvents.has(ev))).toBe(true);
  });

  it('maintains 1:1 EN/HI locale parity, <=7 core slots, and 8-state mock catalog', () => {
    const enMsg = readJson('notifications-center-locales/en/admin-communication-notifications-center-messages.json')['messages'] as Record<string, Record<string, string>>;
    const hiMsg = readJson('notifications-center-locales/hi/admin-communication-notifications-center-messages.json')['messages'] as Record<string, Record<string, string>>;
    const enErr = readJson('notifications-center-locales/en/admin-communication-notifications-center-errors.json')['errors'] as Record<string, Record<string, string>>;
    const hiErr = readJson('notifications-center-locales/hi/admin-communication-notifications-center-errors.json')['errors'] as Record<string, Record<string, string>>;
    expect(Object.keys(enMsg['communication_notifications_center'] ?? {}).sort()).toEqual(Object.keys(hiMsg['communication_notifications_center'] ?? {}).sort());
    expect(Object.keys(enErr['communication_notifications_center'] ?? {}).sort()).toEqual(Object.keys(hiErr['communication_notifications_center'] ?? {}).sort());
    const manifest = readJson('contracts/required-core-contracts.json');
    expect((manifest['consumedHostContracts'] as string[]).length).toBeLessThanOrEqual(7);
    expect(Object.keys(NOTIFICATIONS_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE', 'EMPTY', 'FORBIDDEN', 'NOT_FOUND', 'SERVER_500', 'TIMEOUT', 'UNAUTHORIZED', 'VALIDATION_ERROR',
    ]);
  });
});
