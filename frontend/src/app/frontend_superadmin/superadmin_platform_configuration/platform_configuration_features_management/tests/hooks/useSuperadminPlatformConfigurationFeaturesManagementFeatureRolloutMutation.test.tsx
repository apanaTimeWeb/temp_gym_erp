import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { usePermissions } from '@/lib/usePermissions';

import { SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/api/superadmin_platform_configuration_features_management.query_keys';
import { useSuperadminPlatformConfigurationFeaturesManagementFeatureRolloutMutation } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureRolloutMutation';

import type { ReactNode } from 'react';

vi.mock('@/lib/usePermissions', () => ({ usePermissions: vi.fn() }));

describe('useSuperadminPlatformConfigurationFeaturesManagementFeatureRolloutMutation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(usePermissions).mockReturnValue({
      can: () => false,
      user: { id: 'sa-1', name: 'SA', email: 'sa@example.com', role: 'SUPERADMIN', tenantId: 'tenant-1' },
    });
  });

  it('calls the supplied rollout handler with the selected tenants, idempotency key, and invalidates scoped caches', async () => {
    const onSaveRollout = vi.fn<(tenantIds: string[], idempotencyKey: string) => Promise<void>>().mockResolvedValue(undefined);
    const keyRef = { current: null as string | null };
    const onSuccess = vi.fn();
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const invalidateSpy = vi.spyOn(client, 'invalidateQueries');
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSuperadminPlatformConfigurationFeaturesManagementFeatureRolloutMutation(onSaveRollout, ['tenant-1'], keyRef, onSuccess), { wrapper });
    await act(async () => { await result.current.mutateAsync(); });
    expect(onSaveRollout).toHaveBeenCalledWith(['tenant-1'], expect.any(String));
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_QUERY_KEYS.scopedAll({ tenantId: 'tenant-1', userId: 'sa-1', role: 'SUPERADMIN' }),
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_QUERY_KEYS.scopedTenants({ tenantId: 'tenant-1', userId: 'sa-1', role: 'SUPERADMIN' }),
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_QUERY_KEYS.scopedRolloutInsights({ tenantId: 'tenant-1', userId: 'sa-1', role: 'SUPERADMIN' }),
    });
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(keyRef.current).toBeNull();
  });

  it('keeps a failed rollout visible to the modal and reuses the idempotency key on retry', async () => {
    const onSaveRollout = vi.fn<(tenantIds: string[], idempotencyKey: string) => Promise<void>>()
      .mockRejectedValueOnce(new Error('Temporary failure'))
      .mockResolvedValueOnce(undefined);
    const keyRef = { current: null as string | null };
    const onSuccess = vi.fn();
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSuperadminPlatformConfigurationFeaturesManagementFeatureRolloutMutation(onSaveRollout, ['tenant-1'], keyRef, onSuccess), { wrapper });

    await act(async () => { await expect(result.current.mutateAsync()).rejects.toThrow('Temporary failure'); });
    await waitFor(() => expect(result.current.isError).toBe(true));
    const failedAttemptKey = onSaveRollout.mock.calls[0]?.[1];

    await act(async () => { await act(async () => { await result.current.mutateAsync(); }); });
    expect(onSaveRollout.mock.calls[1]?.[1]).toBe(failedAttemptKey);
    expect(onSuccess).toHaveBeenCalledTimes(1);
  });
});
