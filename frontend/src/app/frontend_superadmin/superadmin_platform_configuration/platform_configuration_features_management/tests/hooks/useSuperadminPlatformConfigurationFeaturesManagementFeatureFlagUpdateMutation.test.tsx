import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { usePermissions } from '@/lib/usePermissions';

import { featuresApi } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/api/superadmin_platform_configuration_features_management.api';
import { SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/api/superadmin_platform_configuration_features_management.query_keys';
import { useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagUpdateMutation } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagUpdateMutation';

import type { ReactNode } from 'react';

vi.mock('@/lib/usePermissions', () => ({ usePermissions: vi.fn() }));
vi.mock('@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/api/superadmin_platform_configuration_features_management.api', () => ({
  featuresApi: { updateFeatureFlag: vi.fn() },
}));

describe('useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagUpdateMutation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(usePermissions).mockReturnValue({
      can: () => false,
      user: { id: 'sa-1', name: 'SA', email: 'sa@example.com', role: 'SUPERADMIN', tenantId: 'tenant-1' },
    });
  });

  it('updates the requested flag, reuses the supplied intent key, and invalidates scoped feature queries', async () => {
    vi.mocked(featuresApi.updateFeatureFlag).mockResolvedValue({
      success: true,
      message: 'Updated',
      data: { id: 'flag-1', name: 'Flag One', description: 'Desc', isGlobalEnabled: true, enabledTenantIds: [] },
      requestId: 'req-1',
    });
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagUpdateMutation(), { wrapper });

    await result.current.mutateAsync({ id: 'flag-1', body: { isGlobalEnabled: true }, idempotencyKey: 'key-1' });

    expect(featuresApi.updateFeatureFlag).toHaveBeenCalledWith('flag-1', { isGlobalEnabled: true }, 'key-1');
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_QUERY_KEYS.scopedAll({ tenantId: 'tenant-1', userId: 'sa-1', role: 'SUPERADMIN' }),
    });
    client.clear();
  });

  it('does not invalidate feature data when the API reports failure', async () => {
    vi.mocked(featuresApi.updateFeatureFlag).mockResolvedValue({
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
    const { result } = renderHook(() => useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagUpdateMutation(), { wrapper });

    await expect(result.current.mutateAsync({ id: 'flag-1', body: { isGlobalEnabled: true }, idempotencyKey: 'key-1' })).rejects.toThrow('Rejected');
    expect(invalidate).not.toHaveBeenCalled();
    client.clear();
  });
});
