// RESPONSIBILITY: Contract checks verifying 7 routes, static-before-param ordering, @Idempotent() metadata, SLA/Event registries, and EN/HI locale parity.
// FLOW: Jest -> inspects controller metadata, global registries, and locale JSON files.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { RequestMethod } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';

import { ENDPOINT_SLA_REGISTRY } from '@/core/config/endpoint-sla.registry';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { EVENT_REGISTRY, isValidEventName } from '@/core/event-registry.constants';

import { COUPONS_EVENTS } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-constants/admin-billing-coupons-management.constants';
import { AdminBillingCouponsManagementCommandController } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-controllers/admin-billing-coupons-management-command.controller';
import { AdminBillingCouponsManagementQueryController } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-controllers/admin-billing-coupons-management-query.controller';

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

describe('AdminBillingCouponsManagement Contract Parity', () => {
  it('registers 7 endpoints in safe order, marks 4 mutations @Idempotent(), and syncs SLA + event registries', () => {
    const qProto = AdminBillingCouponsManagementQueryController.prototype;
    expect(Reflect.getMetadata(PATH_METADATA, qProto.fetchKpis)).toBe('kpis');
    expect(Reflect.getMetadata(METHOD_METADATA, qProto.fetchKpis)).toBe(RequestMethod.GET);
    expect(Reflect.getMetadata(PATH_METADATA, qProto.fetchBranchReferences)).toBe('branch-references');
    expect(Reflect.getMetadata(PATH_METADATA, qProto.fetchCoupons)).toBe('/');

    const cProto = AdminBillingCouponsManagementCommandController.prototype;
    const cMethods = Object.getOwnPropertyNames(cProto);
    expect(cMethods.indexOf('toggleCoupon')).toBeLessThan(cMethods.indexOf('updateCoupon'));
    expect(Reflect.getMetadata(PATH_METADATA, cProto.toggleCoupon)).toBe(':id/toggle');
    expect(Reflect.getMetadata(PATH_METADATA, cProto.updateCoupon)).toBe(':id');
    for (const name of ['createCoupon', 'toggleCoupon', 'updateCoupon', 'deleteCoupon'] as const) {
      expect(Reflect.getMetadata(IDEMPOTENT_METADATA_KEY, cProto[name])).toBe(true);
    }

    const sla = ENDPOINT_SLA_REGISTRY.filter((e) => e.owner === 'admin-billing/billing-coupons-management');
    expect(sla.map((e) => `${e.method} ${e.path}`)).toEqual([
      'GET /api/v1/admin/coupons/kpis',
      'GET /api/v1/admin/coupons/branch-references',
      'GET /api/v1/admin/coupons',
      'POST /api/v1/admin/coupons',
      'PATCH /api/v1/admin/coupons/:id/toggle',
      'PATCH /api/v1/admin/coupons/:id',
      'DELETE /api/v1/admin/coupons/:id',
    ]);

    const adminEvents = Object.values(EVENT_REGISTRY.ADMIN);
    for (const evt of Object.values(COUPONS_EVENTS)) {
      expect(isValidEventName(evt)).toBe(true);
      expect(adminEvents).toContain(evt);
    }
  });

  it('maintains 1:1 EN/HI locale key parity', () => {
    const base = join(
      process.cwd(),
      'src/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-locales',
    );
    for (const file of [
      'admin-billing-coupons-management-messages.json',
      'admin-billing-coupons-management-errors.json',
    ]) {
      const en = JSON.parse(readFileSync(join(base, 'en', file), 'utf8')) as Record<string, unknown>;
      const hi = JSON.parse(readFileSync(join(base, 'hi', file), 'utf8')) as Record<string, unknown>;
      expect(flattenKeys(en)).toEqual(flattenKeys(hi));
    }
  });
});
