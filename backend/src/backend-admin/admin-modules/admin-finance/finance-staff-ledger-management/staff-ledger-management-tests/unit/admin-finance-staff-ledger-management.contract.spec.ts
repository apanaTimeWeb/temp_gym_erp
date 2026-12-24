// RESPONSIBILITY: Contract checks verifying 2 owned read routes (zero collision with Unit 4), SLA registry, and EN/HI locale parity.
// FLOW: Jest -> inspects controller metadata, global SLA registry, and locale JSON files.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { RequestMethod } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';

import { ENDPOINT_SLA_REGISTRY } from '@/core/config/endpoint-sla.registry';

import { AdminFinanceStaffLedgerManagementQueryController } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-controllers/admin-finance-staff-ledger-management-query.controller';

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

describe('AdminFinanceStaffLedgerManagement Contract Parity', () => {
  it('registers strictly 2 owned GET routes synced with SLA registry', () => {
    const qProto = AdminFinanceStaffLedgerManagementQueryController.prototype;
    expect(Reflect.getMetadata(PATH_METADATA, qProto.fetchSummary)).toBe('summary');
    expect(Reflect.getMetadata(METHOD_METADATA, qProto.fetchSummary)).toBe(RequestMethod.GET);
    expect(Reflect.getMetadata(PATH_METADATA, qProto.fetchStaffLedger)).toBe('staff/:id/ledger');
    expect(Reflect.getMetadata(METHOD_METADATA, qProto.fetchStaffLedger)).toBe(RequestMethod.GET);

    const sla = ENDPOINT_SLA_REGISTRY.filter(
      (e) => e.owner === 'admin-finance/finance-staff-ledger-management',
    );
    expect(sla.map((e) => `${e.method} ${e.path}`)).toEqual([
      'GET /api/v1/admin/hr/summary',
      'GET /api/v1/admin/hr/staff/:id/ledger',
    ]);
  });

  it('maintains 1:1 EN/HI locale key parity', () => {
    const base = join(
      process.cwd(),
      'src/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-locales',
    );
    for (const file of [
      'admin-finance-staff-ledger-management-messages.json',
      'admin-finance-staff-ledger-management-errors.json',
    ]) {
      const en = JSON.parse(readFileSync(join(base, 'en', file), 'utf8')) as Record<string, unknown>;
      const hi = JSON.parse(readFileSync(join(base, 'hi', file), 'utf8')) as Record<string, unknown>;
      expect(flattenKeys(en)).toEqual(flattenKeys(hi));
    }
  });
});
