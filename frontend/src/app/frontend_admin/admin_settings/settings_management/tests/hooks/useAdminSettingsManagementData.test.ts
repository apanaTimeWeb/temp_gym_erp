// RESPONSIBILITY: Defines regression tests for useAdminSettingsManagementData.test; it verifies the owning module's behavior and does not implement production runtime behavior.
// DATA FLOW: test setup and controlled fixtures → owning module under test → assertions and cleanup (admin_settings/settings_management/tests/hooks/useAdminSettingsManagementData.test.ts)

import { describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useQuery } from '@tanstack/react-query';
import { useAdminSettingsData } from '@/app/frontend_admin/admin_settings/settings_management/hooks/useAdminSettingsManagementData';

vi.mock('@tanstack/react-query', () => ({ useQuery: vi.fn() }));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ user: { id: 'admin-1', email: 'admin@example.com', tenantId: 'tenant-1', role: 'ADMIN' } }),
}));

describe('useAdminSettingsData', () => {
  it('delegates settings server state to TanStack Query with the scoped module key', () => {
    const queryResult = { data: { data: { general: {} } }, status: 'success' };
    vi.mocked(useQuery).mockReturnValue(queryResult as never);
    const { result } = renderHook(() => useAdminSettingsData());
    expect(result.current).toBe(queryResult);
    expect(useQuery).toHaveBeenCalledWith(expect.objectContaining({
      queryKey: ['admin_settings', { tenantId: 'tenant-1', branchId: undefined, role: 'ADMIN', userId: 'admin-1' }, 'settings'],
      queryFn: expect.any(Function),
      staleTime: 300000,
    }));
  });
});
