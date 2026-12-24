// RESPONSIBILITY: Contract verification for 3 SLA routes, empty event list, EN/HI locale parity, core budget, and 8-state catalog.
// FLOW: Jest -> reads host registries and module JSON contracts -> asserts 1:1 structural compliance.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ENDPOINT_SLA_REGISTRY } from '@/core/config/endpoint-sla.registry';

import { CAMPAIGNS_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-tests/fixtures/admin-communication-whatsapp-campaigns-mock-scenarios';

const MODULE_ROOT = join(
  process.cwd(),
  'src/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns',
);

function readJson(relPath: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(MODULE_ROOT, relPath), 'utf8')) as Record<string, unknown>;
}

describe('communication-whatsapp-campaigns Contract Compliance', () => {
  it('registers strictly 3 read-only GET routes in ENDPOINT_SLA_REGISTRY', () => {
    const owned = ENDPOINT_SLA_REGISTRY.filter((e) => e.owner === 'admin-communication/communication-whatsapp-campaigns');
    expect(owned.map((e) => `${e.method} ${e.path}`).sort()).toEqual([
      'GET /api/v1/admin/campaigns/audiences',
      'GET /api/v1/admin/campaigns/recipients',
      'GET /api/v1/admin/campaigns/templates',
    ]);
    expect(owned.every((e) => !e.idempotencyRequired)).toBe(true);
  });

  it('maintains zero emitted events, <=7 core slots, EN/HI locale parity, and 8-state mock catalog', () => {
    const manifest = readJson('contracts/required-core-contracts.json');
    expect(manifest['emittedEvents']).toEqual([]);
    expect((manifest['consumedHostContracts'] as string[]).length).toBeLessThanOrEqual(7);

    const enMsg = readJson('whatsapp-campaigns-locales/en/admin-communication-whatsapp-campaigns-messages.json')['messages'] as Record<string, Record<string, string>>;
    const hiMsg = readJson('whatsapp-campaigns-locales/hi/admin-communication-whatsapp-campaigns-messages.json')['messages'] as Record<string, Record<string, string>>;
    const enErr = readJson('whatsapp-campaigns-locales/en/admin-communication-whatsapp-campaigns-errors.json')['errors'] as Record<string, Record<string, string>>;
    const hiErr = readJson('whatsapp-campaigns-locales/hi/admin-communication-whatsapp-campaigns-errors.json')['errors'] as Record<string, Record<string, string>>;
    expect(Object.keys(enMsg['communication_whatsapp_campaigns'] ?? {}).sort()).toEqual(Object.keys(hiMsg['communication_whatsapp_campaigns'] ?? {}).sort());
    expect(Object.keys(enErr['communication_whatsapp_campaigns'] ?? {}).sort()).toEqual(Object.keys(hiErr['communication_whatsapp_campaigns'] ?? {}).sort());
    expect(Object.keys(CAMPAIGNS_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE', 'EMPTY', 'FORBIDDEN', 'NOT_FOUND', 'SERVER_500', 'TIMEOUT', 'UNAUTHORIZED', 'VALIDATION_ERROR',
    ]);
  });
});
