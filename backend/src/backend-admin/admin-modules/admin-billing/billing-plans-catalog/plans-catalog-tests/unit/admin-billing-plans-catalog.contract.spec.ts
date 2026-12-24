// RESPONSIBILITY: Contract checks verifying 5 routes, static route ordering, @Idempotent() metadata, SLA/Event registries, and EN/HI locale parity.
// FLOW: Jest -> inspects controller metadata, global registries, and locale JSON files.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { RequestMethod } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';

import { ENDPOINT_SLA_REGISTRY } from '@/core/config/endpoint-sla.registry';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { EVENT_REGISTRY, isValidEventName } from '@/core/event-registry.constants';

import { PLANS_EVENTS } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-constants/admin-billing-plans-catalog.constants';
import { AdminBillingPlansCatalogCommandController } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-controllers/admin-billing-plans-catalog-command.controller';
import { AdminBillingPlansCatalogQueryController } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-controllers/admin-billing-plans-catalog-query.controller';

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

describe('AdminBillingPlansCatalog Contract Parity', () => {
  it('registers 5 endpoints, marks 3 mutations @Idempotent(), and syncs SLA + event registries', () => {
    const qProto = AdminBillingPlansCatalogQueryController.prototype;
    expect(Reflect.getMetadata(PATH_METADATA, qProto.fetchAllPlans)).toBe('fetchAllPlans');
    expect(Reflect.getMetadata(METHOD_METADATA, qProto.fetchAllPlans)).toBe(RequestMethod.GET);
    expect(Reflect.getMetadata(PATH_METADATA, qProto.fetchPlanById)).toBe(':id');

    const cProto = AdminBillingPlansCatalogCommandController.prototype;
    for (const name of ['createPlan', 'updatePlan', 'deletePlan'] as const) {
      expect(Reflect.getMetadata(IDEMPOTENT_METADATA_KEY, cProto[name])).toBe(true);
    }

    const sla = ENDPOINT_SLA_REGISTRY.filter((e) => e.owner === 'admin-billing/billing-plans-catalog');
    expect(sla.map((e) => `${e.method} ${e.path}`)).toEqual([
      'GET /api/v1/admin/plans/fetchAllPlans',
      'GET /api/v1/admin/plans/:id',
      'POST /api/v1/admin/plans/createPlan',
      'POST /api/v1/admin/plans/updatePlan',
      'DELETE /api/v1/admin/plans/deletePlan',
    ]);

    const adminEvents = Object.values(EVENT_REGISTRY.ADMIN);
    for (const evt of Object.values(PLANS_EVENTS)) {
      expect(isValidEventName(evt)).toBe(true);
      expect(adminEvents).toContain(evt);
    }
  });

  it('maintains 1:1 EN/HI locale key parity', () => {
    const base = join(
      process.cwd(),
      'src/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-locales',
    );
    for (const file of [
      'admin-billing-plans-catalog-messages.json',
      'admin-billing-plans-catalog-errors.json',
    ]) {
      const en = JSON.parse(readFileSync(join(base, 'en', file), 'utf8')) as Record<string, unknown>;
      const hi = JSON.parse(readFileSync(join(base, 'hi', file), 'utf8')) as Record<string, unknown>;
      expect(flattenKeys(en)).toEqual(flattenKeys(hi));
    }
  });
});
