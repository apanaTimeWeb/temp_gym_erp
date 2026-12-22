import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { usePermissions } from '@/lib/usePermissions';

import { featuresApi } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/api/superadmin_platform_configuration_features_management.api';
import { SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/api/superadmin_platform_configuration_features_management.query_keys';
import { useSuperadminPlatformConfigurationFeaturesManagementReleaseNoteDeleteMutation } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/hooks/useSuperadminPlatformConfigurationFeaturesManagementReleaseNoteDeleteMutation';

import type { ReactNode } from 'react';

vi.mock('@/lib/usePermissions', () => ({ usePermissions: vi.fn() }));
vi.mock('@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/api/superadmin_platform_configuration_features_management.api', () => ({
  featuresApi: { deleteReleaseNote: vi.fn() },
}));

describe('useSuperadminPlatformConfigurationFeaturesManagementReleaseNoteDeleteMutation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(usePermissions).mockReturnValue({
      can: () => false,
      user: { id: 'sa-1', name: 'SA', email: 'sa@example.com', role: 'SUPERADMIN', tenantId: 'tenant-1' },
    });
  });

  it('deletes by the supplied release-note id and invalidates scoped feature queries', async () => {
    vi.mocked(featuresApi.deleteReleaseNote).mockResolvedValue({ success: true, message: 'Deleted', data: null, requestId: 'req-1' });
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSuperadminPlatformConfigurationFeaturesManagementReleaseNoteDeleteMutation(), { wrapper });

    await result.current.mutateAsync({ id: 'release-1', idempotencyKey: 'delete-intent-1' });

    expect(featuresApi.deleteReleaseNote).toHaveBeenCalledWith('release-1', 'delete-intent-1');
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_QUERY_KEYS.scopedAll({ tenantId: 'tenant-1', userId: 'sa-1', role: 'SUPERADMIN' }),
    });
    client.clear();
  });

  it('preserves cached feature data when deletion fails', async () => {
    vi.mocked(featuresApi.deleteReleaseNote).mockResolvedValue({
      success: false,
      message: 'Rejected',
      data: null,
      errorCode: 'BAD_REQUEST',
      statusCode: StatusCodes.BAD_REQUEST,
      requestId: 'req-fail',
    });
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSuperadminPlatformConfigurationFeaturesManagementReleaseNoteDeleteMutation(), { wrapper });

    await expect(result.current.mutateAsync({ id: 'release-1', idempotencyKey: 'delete-intent-1' })).rejects.toThrow('Rejected');
    expect(invalidate).not.toHaveBeenCalled();
    client.clear();
  });
});
