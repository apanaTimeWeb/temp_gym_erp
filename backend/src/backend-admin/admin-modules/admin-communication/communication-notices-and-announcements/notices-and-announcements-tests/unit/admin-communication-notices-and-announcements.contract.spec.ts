// RESPONSIBILITY: Contract verification for 6 SLA routes, 4 EVENT_REGISTRY entries, EN/HI locale parity, core budget, and 8-state catalog.
// FLOW: Jest -> reads host registries and module JSON contracts -> asserts 1:1 structural compliance.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ENDPOINT_SLA_REGISTRY } from '@/core/config/endpoint-sla.registry';
import { EVENT_REGISTRY, isValidEventName } from '@/core/event-registry.constants';

import { ANNOUNCEMENTS_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-tests/fixtures/admin-communication-notices-and-announcements-mock-scenarios';

const MODULE_ROOT = join(
  process.cwd(),
  'src/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements',
);

function readJson(relPath: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(MODULE_ROOT, relPath), 'utf8')) as Record<string, unknown>;
}

describe('communication-notices-and-announcements Contract Compliance', () => {
  it('registers strictly 6 routes in ENDPOINT_SLA_REGISTRY with idempotency on mutations only', () => {
    const owned = ENDPOINT_SLA_REGISTRY.filter((e) => e.owner === 'admin-communication/communication-notices-and-announcements');
    expect(owned.map((e) => `${e.method} ${e.path}`).sort()).toEqual([
      'DELETE /api/v1/admin/announcements/:id',
      'GET /api/v1/admin/announcements',
      'GET /api/v1/admin/announcements/kpis',
      'PATCH /api/v1/admin/announcements/:id',
      'PATCH /api/v1/admin/announcements/:id/pin',
      'POST /api/v1/admin/announcements',
    ]);
    expect(owned.filter((e) => e.method === 'GET').every((e) => !e.idempotencyRequired)).toBe(true);
    expect(owned.filter((e) => e.method !== 'GET').every((e) => e.idempotencyRequired)).toBe(true);
  });

  it('registers all 4 COMM.ANNOUNCEMENT.* events in global EVENT_REGISTRY', () => {
    const manifest = readJson('contracts/required-core-contracts.json');
    const emitted = manifest['emittedEvents'] as string[];
    const globalEvents = new Set<string>(Object.values(EVENT_REGISTRY.ADMIN));
    expect(emitted).toEqual([
      'COMM.ANNOUNCEMENT.CREATED',
      'COMM.ANNOUNCEMENT.UPDATED',
      'COMM.ANNOUNCEMENT.DELETED',
      'COMM.ANNOUNCEMENT.PIN_TOGGLED',
    ]);
    expect(emitted.every((ev) => isValidEventName(ev) && globalEvents.has(ev))).toBe(true);
  });

  it('maintains 1:1 EN/HI locale parity, <=7 core slots, and 8-state mock catalog', () => {
    const enMsg = readJson('notices-and-announcements-locales/en/admin-communication-notices-and-announcements-messages.json')['messages'] as Record<string, Record<string, string>>;
    const hiMsg = readJson('notices-and-announcements-locales/hi/admin-communication-notices-and-announcements-messages.json')['messages'] as Record<string, Record<string, string>>;
    const enErr = readJson('notices-and-announcements-locales/en/admin-communication-notices-and-announcements-errors.json')['errors'] as Record<string, Record<string, string>>;
    const hiErr = readJson('notices-and-announcements-locales/hi/admin-communication-notices-and-announcements-errors.json')['errors'] as Record<string, Record<string, string>>;
    expect(Object.keys(enMsg['communication_notices_and_announcements'] ?? {}).sort()).toEqual(Object.keys(hiMsg['communication_notices_and_announcements'] ?? {}).sort());
    expect(Object.keys(enErr['communication_notices_and_announcements'] ?? {}).sort()).toEqual(Object.keys(hiErr['communication_notices_and_announcements'] ?? {}).sort());
    const manifest = readJson('contracts/required-core-contracts.json');
    expect((manifest['consumedHostContracts'] as string[]).length).toBeLessThanOrEqual(7);
    expect(Object.keys(ANNOUNCEMENTS_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE', 'EMPTY', 'FORBIDDEN', 'NOT_FOUND', 'SERVER_500', 'TIMEOUT', 'UNAUTHORIZED', 'VALIDATION_ERROR',
    ]);
  });
});
