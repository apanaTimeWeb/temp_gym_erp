// RESPONSIBILITY: Contract checks verifying 3 routes, HTTP verbs, @Idempotent() metadata, SLA/Event registries, and EN/HI locale parity.
// FLOW: Jest -> inspects controller metadata, global registries, and locale JSON files.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { RequestMethod } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';

import { ENDPOINT_SLA_REGISTRY } from '@/core/config/endpoint-sla.registry';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { EVENT_REGISTRY, isValidEventName } from '@/core/event-registry.constants';

import { PAYMENT_METHODS_EVENTS } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-constants/admin-billing-subscription-payment-methods.constants';
import { AdminBillingSubscriptionPaymentMethodsCommandController } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-controllers/admin-billing-subscription-payment-methods-command.controller';
import { AdminBillingSubscriptionPaymentMethodsQueryController } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-controllers/admin-billing-subscription-payment-methods-query.controller';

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

describe('AdminBillingSubscriptionPaymentMethods Contract Parity', () => {
  it('registers strictly 3 owned routes, marks 2 mutations @Idempotent(), and syncs SLA + event registries', () => {
    const qProto = AdminBillingSubscriptionPaymentMethodsQueryController.prototype;
    expect(Reflect.getMetadata(PATH_METADATA, qProto.fetchPaymentMethods)).toBe('fetchPaymentMethods');
    expect(Reflect.getMetadata(METHOD_METADATA, qProto.fetchPaymentMethods)).toBe(RequestMethod.GET);

    const cProto = AdminBillingSubscriptionPaymentMethodsCommandController.prototype;
    expect(Reflect.getMetadata(PATH_METADATA, cProto.setDefaultPaymentMethod)).toBe('setDefaultPaymentMethod');
    expect(Reflect.getMetadata(METHOD_METADATA, cProto.setDefaultPaymentMethod)).toBe(RequestMethod.POST);
    expect(Reflect.getMetadata(PATH_METADATA, cProto.removePaymentMethod)).toBe('removePaymentMethod');
    expect(Reflect.getMetadata(METHOD_METADATA, cProto.removePaymentMethod)).toBe(RequestMethod.DELETE);
    for (const name of ['setDefaultPaymentMethod', 'removePaymentMethod'] as const) {
      expect(Reflect.getMetadata(IDEMPOTENT_METADATA_KEY, cProto[name])).toBe(true);
    }

    const sla = ENDPOINT_SLA_REGISTRY.filter(
      (e) => e.owner === 'admin-billing/billing-subscription-payment-methods',
    );
    expect(sla.map((e) => `${e.method} ${e.path}`)).toEqual([
      'GET /api/v1/admin/subscriptions/fetchPaymentMethods',
      'POST /api/v1/admin/subscriptions/setDefaultPaymentMethod',
      'DELETE /api/v1/admin/subscriptions/removePaymentMethod',
    ]);

    const adminEvents = Object.values(EVENT_REGISTRY.ADMIN);
    for (const evt of Object.values(PAYMENT_METHODS_EVENTS)) {
      expect(isValidEventName(evt)).toBe(true);
      expect(adminEvents).toContain(evt);
    }
  });

  it('maintains 1:1 EN/HI locale key parity', () => {
    const base = join(
      process.cwd(),
      'src/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-locales',
    );
    for (const file of [
      'admin-billing-subscription-payment-methods-messages.json',
      'admin-billing-subscription-payment-methods-errors.json',
    ]) {
      const en = JSON.parse(readFileSync(join(base, 'en', file), 'utf8')) as Record<string, unknown>;
      const hi = JSON.parse(readFileSync(join(base, 'hi', file), 'utf8')) as Record<string, unknown>;
      expect(flattenKeys(en)).toEqual(flattenKeys(hi));
    }
  });
});
