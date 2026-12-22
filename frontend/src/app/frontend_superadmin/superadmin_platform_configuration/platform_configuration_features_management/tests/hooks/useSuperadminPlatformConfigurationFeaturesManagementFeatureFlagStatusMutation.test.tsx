import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { usePermissions } from '@/lib/usePermissions';

import { featuresApi } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/api/superadmin_platform_configuration_features_management.api';
import { useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagStatusMutation } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagStatusMutation';

import type { ReactNode } from 'react';

vi.mock('@/lib/usePermissions', () => ({ usePermissions: vi.fn() }));
vi.mock('@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/api/superadmin_platform_configuration_features_management.api', () => ({ featuresApi: { toggleFeatureFlag: vi.fn() } }));

describe('useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagStatusMutation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(usePermissions).mockReturnValue({
      can: () => false,
      user: { id: 'sa-1', name: 'SA', email: 'sa@example.com', role: 'SUPERADMIN', tenantId: 'tenant-1' },
    });
  });

  it('toggles the requested feature flag with the supplied idempotency key', async () => {
    vi.mocked(featuresApi.toggleFeatureFlag).mockResolvedValue({
      success: true,
      message: 'Updated',
      data: { id: 'flag-1', name: 'Flag One', description: 'Desc', isGlobalEnabled: true, enabledTenantIds: [] },
      requestId: 'req-1',
    });
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagStatusMutation(), { wrapper });
    await result.current.mutateAsync({ id: 'flag-1', enabled: true, idempotencyKey: 'key-1' });
    expect(featuresApi.toggleFeatureFlag).toHaveBeenCalledWith('flag-1', 'key-1');
  });
});
