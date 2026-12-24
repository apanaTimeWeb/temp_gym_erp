// RESPONSIBILITY: Contract, SLA, EN/HI locale parity, core slot budget, and 8-state catalog tests for profile-overview.
// FLOW: Jest -> filesystem contract assertions.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ENDPOINT_SLA_REGISTRY } from '@/core/config/endpoint-sla.registry';

import { PROFILE_OVERVIEW_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-tests/fixtures/admin-profile-overview-mock-scenarios';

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

describe('profile-overview contract & isolation', () => {
  it('registers all 3 endpoints in ENDPOINT_SLA_REGISTRY with exact Rule 103 idempotency flags', () => {
    const fetchEntry = ENDPOINT_SLA_REGISTRY.find((e) => e.method === 'GET' && e.path === '/api/v1/admin/adminProfile/fetchProfile');
    const updateEntry = ENDPOINT_SLA_REGISTRY.find((e) => e.method === 'POST' && e.path === '/api/v1/admin/adminProfile/updateProfile');
    const pwdEntry = ENDPOINT_SLA_REGISTRY.find((e) => e.method === 'POST' && e.path === '/api/v1/admin/adminProfile/updatePassword');
    expect(fetchEntry?.idempotencyRequired).toBe(false);
    expect(updateEntry?.idempotencyRequired).toBe(true);
    expect(pwdEntry?.idempotencyRequired).toBe(true);
  });

  it('respects core slot budget (<=7) and declares emitted events', () => {
    const manifest = JSON.parse(readFileSync(join(ROOT, 'contracts', 'required-core-contracts.json'), 'utf8')) as {
      consumedHostContracts: string[];
      emittedEvents: string[];
      externalDependencyBudget: number;
    };
    expect(manifest.externalDependencyBudget).toBe(7);
    expect(manifest.consumedHostContracts.length).toBeLessThanOrEqual(7);
    expect(manifest.emittedEvents).toEqual(['ADMIN.PROFILE.UPDATED', 'ADMIN.PROFILE.PASSWORD_UPDATED']);
  });

  it('maintains 1:1 EN/HI locale key parity', () => {
    for (const suffix of ['messages', 'errors'] as const) {
      const en = JSON.parse(readFileSync(join(ROOT, 'overview-locales', 'en', `admin-profile-overview-${suffix}.json`), 'utf8')) as Record<string, unknown>;
      const hi = JSON.parse(readFileSync(join(ROOT, 'overview-locales', 'hi', `admin-profile-overview-${suffix}.json`), 'utf8')) as Record<string, unknown>;
      expect(collectKeys(en)).toEqual(collectKeys(hi));
    }
  });

  it('exposes complete 8-state deterministic mock scenario catalog', () => {
    expect(Object.keys(PROFILE_OVERVIEW_MOCK_SCENARIOS).sort()).toEqual([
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
