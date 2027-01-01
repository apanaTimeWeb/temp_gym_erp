// RESPONSIBILITY: Contract verification for 2 SLA routes, EVENT_REGISTRY, EN/HI locale parity, <=7 core slots, and 8-state catalog.
// FLOW: Jest -> reads host registries and module JSON contracts -> asserts 1:1 structural compliance.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ENDPOINT_SLA_REGISTRY } from '@/core/config/endpoint-sla.registry';
import { EVENT_REGISTRY } from '@/core/event-registry.constants';

import { SUB_PLANS_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-tests/fixtures/admin-billing-subscription-plans-mock-scenarios';

const MODULE_ROOT = join(
  process.cwd(),
  'src/backend-admin/admin-modules/admin-billing/billing-subscription-plans',
);

function readJson(relPath: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(MODULE_ROOT, relPath), 'utf8')) as Record<string, unknown>;
}

describe('billing-subscription-plans Contract Compliance', () => {
  it('registers strictly 2 owned routes in ENDPOINT_SLA_REGISTRY with Rule 103 idempotency on POST only', () => {
    const owned = ENDPOINT_SLA_REGISTRY.filter((e) => e.owner === 'admin-billing/billing-subscription-plans');
    expect(owned.map((e) => `${e.method} ${e.path}`).sort()).toEqual([
      'GET /api/v1/admin/subscriptions/fetchPlans',
      'POST /api/v1/admin/subscriptions/upgradePlan',
    ]);
    expect(owned.filter((e) => e.method === 'POST').every((e) => e.idempotencyRequired)).toBe(true);
    expect(owned.filter((e) => e.method === 'GET').every((e) => !e.idempotencyRequired)).toBe(true);
  });

  it('registers BILLING.SUBSCRIPTION.UPGRADE_REQUESTED, <=7 core slots, EN/HI locale parity, and 8-state catalog', () => {
    const manifest = readJson('contracts/required-core-contracts.json');
    expect(manifest['emittedEvents']).toEqual([EVENT_REGISTRY.ADMIN.BILLING_SUBSCRIPTION_UPGRADE_REQUESTED]);
    expect((manifest['consumedHostContracts'] as string[]).length).toBeLessThanOrEqual(7);

    const enMsg = readJson('subscription-plans-locales/en/admin-billing-subscription-plans-messages.json')['messages'] as Record<string, Record<string, string>>;
    const hiMsg = readJson('subscription-plans-locales/hi/admin-billing-subscription-plans-messages.json')['messages'] as Record<string, Record<string, string>>;
    const enErr = readJson('subscription-plans-locales/en/admin-billing-subscription-plans-errors.json')['errors'] as Record<string, Record<string, string>>;
    const hiErr = readJson('subscription-plans-locales/hi/admin-billing-subscription-plans-errors.json')['errors'] as Record<string, Record<string, string>>;
    expect(Object.keys(enMsg['billing_subscription_plans'] ?? {}).sort()).toEqual(Object.keys(hiMsg['billing_subscription_plans'] ?? {}).sort());
    expect(Object.keys(enErr['billing_subscription_plans'] ?? {}).sort()).toEqual(Object.keys(hiErr['billing_subscription_plans'] ?? {}).sort());
    expect(Object.keys(SUB_PLANS_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE', 'EMPTY', 'FORBIDDEN', 'NOT_FOUND', 'SERVER_500', 'TIMEOUT', 'UNAUTHORIZED', 'VALIDATION_ERROR',
    ]);
  });
});
