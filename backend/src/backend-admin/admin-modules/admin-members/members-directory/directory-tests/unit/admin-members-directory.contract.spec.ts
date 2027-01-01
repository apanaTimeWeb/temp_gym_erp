// RESPONSIBILITY: Contract & architecture checks enforcing read-only HTTP verbs, route ordering, SLA registration, and EN/HI locale parity.
// FLOW: Jest -> inspects controller metadata, endpoint-sla registry, and JSON locale files.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { RequestMethod } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';

import { ENDPOINT_SLA_REGISTRY } from '@/core/config/endpoint-sla.registry';

import { AdminMembersDirectoryQueryController } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-controllers/admin-members-directory-query.controller';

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

describe('AdminMembersDirectory Contract Parity', () => {
  it('exposes strictly 4 read-only GET endpoints with static routes before :id', () => {
    const proto = AdminMembersDirectoryQueryController.prototype;
    const handlers = ['fetchSummary', 'fetchMembers', 'exportMembers', 'fetchMemberById'] as const;
    const routes = handlers.map((name) => {
      const fn = proto[name];
      return {
        name,
        method: Reflect.getMetadata(METHOD_METADATA, fn) as RequestMethod,
        path: Reflect.getMetadata(PATH_METADATA, fn) as string,
      };
    });

    for (const r of routes) {
      expect(r.method).toBe(RequestMethod.GET);
    }
    expect(routes.map((r) => r.path)).toEqual(['summary', 'list', 'export', ':id']);

    const slaEntries = ENDPOINT_SLA_REGISTRY.filter(
      (entry) => entry.owner === 'admin-members/members-directory',
    );
    expect(slaEntries.map((e) => `${e.method} ${e.path}`)).toEqual([
      'GET /api/v1/admin/members/summary',
      'GET /api/v1/admin/members/list',
      'GET /api/v1/admin/members/export',
      'GET /api/v1/admin/members/:id',
    ]);
  });

  it('maintains 1:1 EN/HI locale key parity', () => {
    const base = join(
      process.cwd(),
      'src/backend-admin/admin-modules/admin-members/members-directory/directory-locales',
    );
    for (const file of [
      'admin-members-directory-messages.json',
      'admin-members-directory-errors.json',
    ]) {
      const en = JSON.parse(readFileSync(join(base, 'en', file), 'utf8')) as Record<string, unknown>;
      const hi = JSON.parse(readFileSync(join(base, 'hi', file), 'utf8')) as Record<string, unknown>;
      expect(flattenKeys(en)).toEqual(flattenKeys(hi));
    }
  });
});
