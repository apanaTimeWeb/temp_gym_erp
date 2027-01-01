// RESPONSIBILITY: Defines regression tests for AdminProfileOverviewSchemas.test; it verifies the owning module's behavior and does not implement production runtime behavior.
// DATA FLOW: test setup and controlled fixtures → owning module under test → assertions and cleanup (admin_profile/profile_overview/tests/schemas/AdminProfileOverviewSchemas.test.ts)

import { describe, expect, it } from 'vitest';
import { updateAdminPasswordPayloadSchema } from '@/app/frontend_admin/admin_profile/profile_overview/schemas/AdminProfileOverviewSchemas';

describe('updateAdminPasswordPayloadSchema', () => {
  const valid = { currentPassword: 'Old!Password1', newPassword: 'New!Password2', confirmPassword: 'New!Password2' };

  it('accepts non-empty current password and matching strong new passwords', () => {
    expect(updateAdminPasswordPayloadSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects blank current password', () => {
    expect(updateAdminPasswordPayloadSchema.safeParse({ ...valid, currentPassword: '' }).success).toBe(false);
  });

  it('rejects blank, too-short, or weak new passwords', () => {
    expect(updateAdminPasswordPayloadSchema.safeParse({ ...valid, newPassword: '', confirmPassword: '' }).success).toBe(false);
    expect(updateAdminPasswordPayloadSchema.safeParse({ ...valid, newPassword: 'short', confirmPassword: 'short' }).success).toBe(false);
    const weak = updateAdminPasswordPayloadSchema.safeParse({ ...valid, newPassword: 'new-passphrase', confirmPassword: 'new-passphrase' });
    expect(weak.success).toBe(false);
    if (!weak.success) expect(weak.error.issues.some((i) => i.message === 'profile.validation.passwordPolicy')).toBe(true);
  });

  it('rejects unchanged password and non-matching confirmation', () => {
    const unchanged = updateAdminPasswordPayloadSchema.safeParse({ ...valid, newPassword: valid.currentPassword, confirmPassword: valid.currentPassword });
    expect(unchanged.success).toBe(false);
    if (!unchanged.success) expect(unchanged.error.issues.some((i) => i.message === 'profile.validation.passwordUnchanged')).toBe(true);

    const result = updateAdminPasswordPayloadSchema.safeParse({ ...valid, confirmPassword: 'Different!Password3' });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues.some((issue) => issue.path[0] === 'confirmPassword')).toBe(true);
  });
});
