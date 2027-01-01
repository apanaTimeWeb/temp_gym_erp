// RESPONSIBILITY: Contract verification for 1 SLA route, empty event list, EN/HI locale parity, <=7 core slots, and 8-state catalog.
// FLOW: Jest -> reads host registries and module JSON contracts -> asserts 1:1 structural compliance.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ENDPOINT_SLA_REGISTRY } from '@/core/config/endpoint-sla.registry';

import { SUB_INVOICES_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-tests/fixtures/admin-billing-subscription-invoices-mock-scenarios';

const MODULE_ROOT = join(
  process.cwd(),
  'src/backend-admin/admin-modules/admin-billing/billing-subscription-invoices',
);

function readJson(relPath: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(MODULE_ROOT, relPath), 'utf8')) as Record<string, unknown>;
}

describe('billing-subscription-invoices Contract Compliance', () => {
  it('registers strictly 1 read-only GET route in ENDPOINT_SLA_REGISTRY', () => {
    const owned = ENDPOINT_SLA_REGISTRY.filter((e) => e.owner === 'admin-billing/billing-subscription-invoices');
    expect(owned.map((e) => `${e.method} ${e.path}`)).toEqual([
      'GET /api/v1/admin/subscriptions/fetchInvoices',
    ]);
    expect(owned[0]?.idempotencyRequired).toBe(false);
  });

  it('maintains zero emitted events, <=7 core slots, EN/HI locale parity, and 8-state mock catalog', () => {
    const manifest = readJson('contracts/required-core-contracts.json');
    expect(manifest['emittedEvents']).toEqual([]);
    expect((manifest['consumedHostContracts'] as string[]).length).toBeLessThanOrEqual(7);

    const enMsg = readJson('subscription-invoices-locales/en/admin-billing-subscription-invoices-messages.json')['messages'] as Record<string, Record<string, string>>;
    const hiMsg = readJson('subscription-invoices-locales/hi/admin-billing-subscription-invoices-messages.json')['messages'] as Record<string, Record<string, string>>;
    const enErr = readJson('subscription-invoices-locales/en/admin-billing-subscription-invoices-errors.json')['errors'] as Record<string, Record<string, string>>;
    const hiErr = readJson('subscription-invoices-locales/hi/admin-billing-subscription-invoices-errors.json')['errors'] as Record<string, Record<string, string>>;
    expect(Object.keys(enMsg['billing_subscription_invoices'] ?? {}).sort()).toEqual(Object.keys(hiMsg['billing_subscription_invoices'] ?? {}).sort());
    expect(Object.keys(enErr['billing_subscription_invoices'] ?? {}).sort()).toEqual(Object.keys(hiErr['billing_subscription_invoices'] ?? {}).sort());
    expect(Object.keys(SUB_INVOICES_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE', 'EMPTY', 'FORBIDDEN', 'NOT_FOUND', 'SERVER_500', 'TIMEOUT', 'UNAUTHORIZED', 'VALIDATION_ERROR',
    ]);
  });
});
