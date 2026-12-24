// RESPONSIBILITY: Contract, SLA, EN/HI locale parity, core slot budget, and 8-state catalog tests for hr-performance-analytics.
// FLOW: Jest -> filesystem contract assertions.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ENDPOINT_SLA_REGISTRY } from '@/core/config/endpoint-sla.registry';

import { HR_PERFORMANCE_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-tests/fixtures/admin-hr-performance-analytics-mock-scenarios';

const ROOT = join(__dirname, '..', '..');

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const next = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) keys.push(...collectKeys(v as Record<string, unknown>, next));
    else keys.push(next);
  }
  return keys.sort();
}

describe('hr-performance-analytics contract & isolation', () => {
  it('registers GET /api/v1/admin/hr/performance in ENDPOINT_SLA_REGISTRY without idempotency key', () => {
    const entry = ENDPOINT_SLA_REGISTRY.find(
      (e) => e.method === 'GET' && e.path === '/api/v1/admin/hr/performance' && e.owner === 'admin-hr/hr-performance-analytics',
    );
    expect(entry).toBeDefined();
    expect(entry?.idempotencyRequired).toBe(false);
  });

  it('respects core slot budget (<=7) and emits zero events', () => {
    const manifest = JSON.parse(readFileSync(join(ROOT, 'contracts', 'required-core-contracts.json'), 'utf8')) as {
      consumedHostContracts: string[];
      emittedEvents: string[];
      externalDependencyBudget: number;
    };
    expect(manifest.externalDependencyBudget).toBe(7);
    expect(manifest.consumedHostContracts.length).toBeLessThanOrEqual(7);
    expect(manifest.emittedEvents).toEqual([]);
  });

  it('maintains 1:1 EN/HI locale key parity', () => {
    for (const suffix of ['messages', 'errors'] as const) {
      const en = JSON.parse(readFileSync(join(ROOT, 'performance-analytics-locales', 'en', `admin-hr-performance-analytics-${suffix}.json`), 'utf8')) as Record<string, unknown>;
      const hi = JSON.parse(readFileSync(join(ROOT, 'performance-analytics-locales', 'hi', `admin-hr-performance-analytics-${suffix}.json`), 'utf8')) as Record<string, unknown>;
      expect(collectKeys(en)).toEqual(collectKeys(hi));
    }
  });

  it('exposes complete 8-state deterministic mock scenario catalog', () => {
    expect(Object.keys(HR_PERFORMANCE_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
  });
});
