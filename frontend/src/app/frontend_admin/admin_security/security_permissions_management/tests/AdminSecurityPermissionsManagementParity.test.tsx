// RESPONSIBILITY: Regression tests for Unit 44 BE role parity, 19-key catalog validation, and sticky matrix z-index layering.
// DATA FLOW: Live BE-shaped payloads + rendered matrix -> assertions.

import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import AdminSecurityPermissionsManagementMatrix from '@/app/frontend_admin/admin_security/security_permissions_management/components/matrix/AdminSecurityPermissionsManagementMatrix';
import {
  rolePermissionsSchema,
  staffOverrideSchema,
  updateStaffPermissionPayloadSchema,
} from '@/app/frontend_admin/admin_security/security_permissions_management/schemas/AdminSecurityPermissionsManagementSchemas';
import { useAdminPermissionsLogic } from '@/app/frontend_admin/admin_security/security_permissions_management/hooks/useAdminSecurityPermissionsManagementLogic';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock('@/app/frontend_admin/admin_security/security_permissions_management/hooks/useAdminSecurityPermissionsManagementLogic', () => ({
  useAdminPermissionsLogic: vi.fn(),
}));

describe('security_permissions_management Unit 44 parity & layering', () => {
  it('normalizes uppercase BE role codes and enforces the 19-key catalog allowlist', () => {
    expect(rolePermissionsSchema.parse({ role: 'MANAGER', permissions: { 'members.view': true } }).role).toBe('manager');
    expect(
      staffOverrideSchema.parse({
        staffId: '44444444-4444-4444-8444-444444444401',
        staffName: 'Ravi Manager',
        role: 'TRAINER',
        overrides: { 'reports.export': false },
      }).role,
    ).toBe('trainer');

    expect(updateStaffPermissionPayloadSchema.safeParse({ permission: 'reports.export', enabled: false }).success).toBe(true);
    expect(updateStaffPermissionPayloadSchema.safeParse({ permission: 'superadmin.tenants.delete', enabled: true }).success).toBe(false);
    expect(updateStaffPermissionPayloadSchema.safeParse({ permission: '*', enabled: true }).success).toBe(false);
  });

  it('keeps sticky matrix header at z-10 without z-20 conflict and omits z-10 on tbody row headers', () => {
    vi.mocked(useAdminPermissionsLogic).mockReturnValue({
      status: 'success',
      roleDefaults: [
        { role: 'manager', permissions: { 'members.view': true } },
        { role: 'trainer', permissions: { 'members.view': true } },
        { role: 'receptionist', permissions: { 'members.view': false } },
      ],
      overrides: [],
      allOverridesCount: 0,
      hasActiveFilters: false,
      clearFilters: vi.fn(),
      saving: false,
      activeRole: 'all',
      staffSearch: '',
      toggleStaffPermission: vi.fn(),
      resetToDefaults: vi.fn(),
      retry: vi.fn(),
      isError: false,
    });

    const { container } = render(<AdminSecurityPermissionsManagementMatrix />);
    expect(container.querySelector('.z-20')).toBeNull();
    const firstColHeader = screen.getAllByRole('columnheader')[0];
    expect(firstColHeader?.className).toContain('z-10');
    const rowHeader = container.querySelector('tbody th[scope="row"]');
    expect(rowHeader?.className).not.toContain('z-10');
  });
});
