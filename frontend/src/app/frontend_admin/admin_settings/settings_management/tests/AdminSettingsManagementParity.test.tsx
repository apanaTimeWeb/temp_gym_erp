// RESPONSIBILITY: Regression tests for Unit 45 SSRF webhook parity, uppercase role normalization, and strict update schema.
// DATA FLOW: FE Zod schemas -> parity assertions against live BE contracts.

import { describe, expect, it } from 'vitest';
import {
  AdminSettingsRolePermissionReferenceSchema,
  AdminSettingsUpdateSchema,
  AppIntegrationSettingsSchema,
} from '@/app/frontend_admin/admin_settings/settings_management/schemas/AdminSettingsManagementSchemas';

const baseIntegration = {
  memberAppEnabled: true,
  qrCheckInEnabled: true,
  onlinePaymentsEnabled: false,
  dietPlanEnabled: false,
  workoutPlanEnabled: false,
  progressTrackingEnabled: false,
  pushNotificationsEnabled: false,
};

describe('settings_management Unit 45 parity & SSRF guard', () => {
  it('blocks loopback, metadata, CGNAT, and IPv6-unspecified webhook targets', () => {
    expect(AppIntegrationSettingsSchema.safeParse({ ...baseIntegration, webhookUrl: 'https://hooks.example.com/events' }).success).toBe(true);
    for (const bad of [
      'https://metadata.google.internal/computeMetadata',
      'https://localhost.localdomain/hook',
      'https://100.64.0.1/hook',
      'https://[::1]/hook',
      'https://[::]/hook',
      'http://hooks.example.com/events',
    ]) {
      expect(AppIntegrationSettingsSchema.safeParse({ ...baseIntegration, webhookUrl: bad }).success).toBe(false);
    }
  });

  it('normalizes uppercase BE role codes in roles-permissions reference', () => {
    const parsed = AdminSettingsRolePermissionReferenceSchema.parse({
      roleDefaults: [{ role: 'MANAGER', permissions: { 'members.view': true } }],
      gymOverrides: [{ gymId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa45', gymName: 'Alpha', role: 'RECEPTIONIST', overrides: { 'reports.export': false } }],
    });
    expect(parsed.roleDefaults[0]?.role).toBe('manager');
    expect(parsed.gymOverrides[0]?.role).toBe('receptionist');
  });

  it('rejects general.twoFactorAuth and client-supplied gymId in update payload', () => {
    expect(AdminSettingsUpdateSchema.safeParse({ general: { twoFactorAuth: true } }).success).toBe(false);
    expect(AdminSettingsUpdateSchema.safeParse({ gymId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' }).success).toBe(false);
    expect(AdminSettingsUpdateSchema.safeParse({ general: { timezone: 'Asia/Kolkata' } }).success).toBe(true);
  });
});
