// RESPONSIBILITY: Contract checks verifying 8 routes, HTTP verbs, @Idempotent() metadata, SLA/Event registries, and EN/HI locale parity.
// FLOW: Jest -> inspects controller metadata, global registries, and locale JSON files.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { RequestMethod } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';

import { ENDPOINT_SLA_REGISTRY } from '@/core/config/endpoint-sla.registry';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { EVENT_REGISTRY, isValidEventName } from '@/core/event-registry.constants';

import { ATTENDANCE_EVENTS } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-constants/admin-attendance-dashboard.constants';
import { AdminAttendanceDashboardCommandController } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-controllers/admin-attendance-dashboard-command.controller';
import { AdminAttendanceDashboardQueryController } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-controllers/admin-attendance-dashboard-query.controller';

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

describe('AdminAttendanceDashboard Contract Parity', () => {
  it('registers 8 routes, marks 2 mutations @Idempotent(), and syncs SLA + event registries', () => {
    const qProto = AdminAttendanceDashboardQueryController.prototype;
    expect(Reflect.getMetadata(PATH_METADATA, qProto.fetchRecords)).toBe('records');
    expect(Reflect.getMetadata(METHOD_METADATA, qProto.fetchRecords)).toBe(RequestMethod.GET);
    expect(Reflect.getMetadata(PATH_METADATA, qProto.fetchSummary)).toBe('summary');
    expect(Reflect.getMetadata(PATH_METADATA, qProto.fetchTrend)).toBe('trend');
    expect(Reflect.getMetadata(PATH_METADATA, qProto.fetchBranchReferences)).toBe('branch-references');
    expect(Reflect.getMetadata(PATH_METADATA, qProto.fetchStaffRecords)).toBe('staff-records');
    expect(Reflect.getMetadata(PATH_METADATA, qProto.fetchStaffOptions)).toBe('staff-options');

    const cProto = AdminAttendanceDashboardCommandController.prototype;
    expect(Reflect.getMetadata(PATH_METADATA, cProto.createStaffRecord)).toBe('staff-records');
    expect(Reflect.getMetadata(METHOD_METADATA, cProto.createStaffRecord)).toBe(RequestMethod.POST);
    expect(Reflect.getMetadata(PATH_METADATA, cProto.updateStaffRecord)).toBe('staff-records/:id');
    expect(Reflect.getMetadata(METHOD_METADATA, cProto.updateStaffRecord)).toBe(RequestMethod.PATCH);
    for (const name of ['createStaffRecord', 'updateStaffRecord'] as const) {
      expect(Reflect.getMetadata(IDEMPOTENT_METADATA_KEY, cProto[name])).toBe(true);
    }

    const sla = ENDPOINT_SLA_REGISTRY.filter((e) => e.owner === 'admin-attendance/attendance-dashboard');
    expect(sla.map((e) => `${e.method} ${e.path}`)).toEqual([
      'GET /api/v1/admin/attendance/records',
      'GET /api/v1/admin/attendance/summary',
      'GET /api/v1/admin/attendance/trend',
      'GET /api/v1/admin/attendance/branch-references',
      'GET /api/v1/admin/attendance/staff-records',
      'GET /api/v1/admin/attendance/staff-options',
      'POST /api/v1/admin/attendance/staff-records',
      'PATCH /api/v1/admin/attendance/staff-records/:id',
    ]);

    const adminEvents = Object.values(EVENT_REGISTRY.ADMIN);
    for (const evt of Object.values(ATTENDANCE_EVENTS)) {
      expect(isValidEventName(evt)).toBe(true);
      expect(adminEvents).toContain(evt);
    }
  });

  it('maintains 1:1 EN/HI locale key parity', () => {
    const base = join(
      process.cwd(),
      'src/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-locales',
    );
    for (const file of [
      'admin-attendance-dashboard-messages.json',
      'admin-attendance-dashboard-errors.json',
    ]) {
      const en = JSON.parse(readFileSync(join(base, 'en', file), 'utf8')) as Record<string, unknown>;
      const hi = JSON.parse(readFileSync(join(base, 'hi', file), 'utf8')) as Record<string, unknown>;
      expect(flattenKeys(en)).toEqual(flattenKeys(hi));
    }
  });
});
