// RESPONSIBILITY: Contract & architecture checks verifying 6 endpoints, static route ordering, @Idempotent() metadata, SLA/Event registries, and EN/HI locale parity.
// FLOW: Jest -> inspects controller metadata, global registries, and locale JSON files.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { RequestMethod } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';

import { ENDPOINT_SLA_REGISTRY } from '@/core/config/endpoint-sla.registry';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { EVENT_REGISTRY, isValidEventName } from '@/core/event-registry.constants';

import { BLACKLIST_EVENTS } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-constants/admin-members-blacklist-management.constants';
import { AdminMembersBlacklistManagementCommandController } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-controllers/admin-members-blacklist-management-command.controller';
import { AdminMembersBlacklistManagementQueryController } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-controllers/admin-members-blacklist-management-query.controller';

function flattenKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const next = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...flattenKeys(v as Record<string, unknown>, next));
    } else {
      keys.push(next);
    }
  }
  return keys.sort();
}

describe('AdminMembersBlacklistManagement Contract Parity', () => {
  it('registers 6 routes, marks all 4 mutations @Idempotent(), and syncs SLA + event registries', () => {
    const qProto = AdminMembersBlacklistManagementQueryController.prototype;
    expect(Reflect.getMetadata(PATH_METADATA, qProto.fetchKpis)).toBe('kpis');
    expect(Reflect.getMetadata(METHOD_METADATA, qProto.fetchKpis)).toBe(RequestMethod.GET);
    expect(Reflect.getMetadata(METHOD_METADATA, qProto.fetchBlacklist)).toBe(RequestMethod.GET);

    const cProto = AdminMembersBlacklistManagementCommandController.prototype;
    for (const name of ['addToBlacklist', 'removeFromBlacklist', 'propagateToAllBranches', 'toggleBlacklist'] as const) {
      expect(Reflect.getMetadata(IDEMPOTENT_METADATA_KEY, cProto[name])).toBe(true);
    }

    const sla = ENDPOINT_SLA_REGISTRY.filter((e) => e.owner === 'admin-members/members-blacklist-management');
    expect(sla.map((e) => `${e.method} ${e.path}`)).toEqual([
      'GET /api/v1/admin/blacklist/kpis',
      'GET /api/v1/admin/blacklist',
      'POST /api/v1/admin/blacklist',
      'DELETE /api/v1/admin/blacklist/:id/remove',
      'PATCH /api/v1/admin/blacklist/:id/propagate',
      'PATCH /api/v1/admin/blacklist/:id',
    ]);

    const adminEvents = Object.values(EVENT_REGISTRY.ADMIN);
    for (const evt of Object.values(BLACKLIST_EVENTS)) {
      expect(isValidEventName(evt)).toBe(true);
      expect(adminEvents).toContain(evt);
    }
  });

  it('maintains 1:1 EN/HI locale key parity', () => {
    const base = join(
      process.cwd(),
      'src/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-locales',
    );
    for (const file of [
      'admin-members-blacklist-management-messages.json',
      'admin-members-blacklist-management-errors.json',
    ]) {
      const en = JSON.parse(readFileSync(join(base, 'en', file), 'utf8')) as Record<string, unknown>;
      const hi = JSON.parse(readFileSync(join(base, 'hi', file), 'utf8')) as Record<string, unknown>;
      expect(flattenKeys(en)).toEqual(flattenKeys(hi));
    }
  });
});
