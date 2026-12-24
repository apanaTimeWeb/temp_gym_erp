// RESPONSIBILITY: Contract verification for 3 SLA routes, EVENT_REGISTRY, EN/HI locale parity, <=7 core slots, and 8-state catalog.
// FLOW: Jest -> reads host registries and module JSON contracts -> asserts 1:1 structural compliance.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ENDPOINT_SLA_REGISTRY } from '@/core/config/endpoint-sla.registry';
import { EVENT_REGISTRY } from '@/core/event-registry.constants';

import { SUB_OVERVIEW_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-tests/fixtures/admin-billing-subscriptions-overview-mock-scenarios';

const MODULE_ROOT = join(
  process.cwd(),
  'src/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview',
);

function readJson(relPath: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(MODULE_ROOT, relPath), 'utf8')) as Record<string, unknown>;
}

describe('billing-subscriptions-overview Contract Compliance', () => {
  it('registers strictly 3 owned routes in ENDPOINT_SLA_REGISTRY with Rule 103 idempotency on POST only', () => {
    const owned = ENDPOINT_SLA_REGISTRY.filter((e) => e.owner === 'admin-billing/billing-subscriptions-overview');
    expect(owned.map((e) => `${e.method} ${e.path}`).sort()).toEqual([
      'GET /api/v1/admin/subscriptions/fetchKPIs',
      'GET /api/v1/admin/subscriptions/fetchSubscription',
      'POST /api/v1/admin/subscriptions/toggleAutoRenew',
    ]);
    expect(owned.filter((e) => e.method === 'POST').every((e) => e.idempotencyRequired)).toBe(true);
    expect(owned.filter((e) => e.method === 'GET').every((e) => !e.idempotencyRequired)).toBe(true);
  });

  it('registers BILLING.SUBSCRIPTION.AUTO_RENEW_TOGGLED, <=7 core slots, EN/HI locale parity, and 8-state catalog', () => {
    const manifest = readJson('contracts/required-core-contracts.json');
    expect(manifest['emittedEvents']).toEqual([EVENT_REGISTRY.ADMIN.BILLING_SUBSCRIPTION_AUTO_RENEW_TOGGLED]);
    expect((manifest['consumedHostContracts'] as string[]).length).toBeLessThanOrEqual(7);

    const enMsg = readJson('subscriptions-overview-locales/en/admin-billing-subscriptions-overview-messages.json')['messages'] as Record<string, Record<string, string>>;
    const hiMsg = readJson('subscriptions-overview-locales/hi/admin-billing-subscriptions-overview-messages.json')['messages'] as Record<string, Record<string, string>>;
    const enErr = readJson('subscriptions-overview-locales/en/admin-billing-subscriptions-overview-errors.json')['errors'] as Record<string, Record<string, string>>;
    const hiErr = readJson('subscriptions-overview-locales/hi/admin-billing-subscriptions-overview-errors.json')['errors'] as Record<string, Record<string, string>>;
    expect(Object.keys(enMsg['billing_subscriptions_overview'] ?? {}).sort()).toEqual(Object.keys(hiMsg['billing_subscriptions_overview'] ?? {}).sort());
    expect(Object.keys(enErr['billing_subscriptions_overview'] ?? {}).sort()).toEqual(Object.keys(hiErr['billing_subscriptions_overview'] ?? {}).sort());
    expect(Object.keys(SUB_OVERVIEW_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE', 'EMPTY', 'FORBIDDEN', 'NOT_FOUND', 'SERVER_500', 'TIMEOUT', 'UNAUTHORIZED', 'VALIDATION_ERROR',
    ]);
  });
});
