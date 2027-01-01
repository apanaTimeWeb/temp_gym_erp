import { createElement } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { usePermissions } from '@/lib/usePermissions';

import { settingsApi } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/api/superadmin_platform_configuration_settings_general.api';
import { SUPERADMIN_PLATFORM_CONFIGURATION_SETTINGS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/api/superadmin_platform_configuration_settings_general.query_keys';
import { useSuperadminPlatformConfigurationSettingsGeneralUpdateMutation } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/hooks/useSuperadminPlatformConfigurationSettingsGeneralUpdateMutation';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/usePermissions', () => ({ usePermissions: vi.fn() }));
vi.mock('@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/api/superadmin_platform_configuration_settings_general.api', () => ({ settingsApi: { updateSetting: vi.fn() } }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(usePermissions).mockReturnValue({
    can: () => false,
    user: {
      id: 'sa-1',
      name: 'Superadmin One',
      email: 'sa1@example.com',
      role: 'SUPERADMIN',
      tenantId: 'tenant-1',
    },
  });
});

describe('useSuperadminPlatformConfigurationSettingsGeneralUpdateMutation', () => {
  it('persists a setting through the feature API and invalidates scoped query key', async () => {
    vi.mocked(settingsApi.updateSetting).mockResolvedValue({
      success: true,
      message: 'Saved',
      requestId: 'req-save-1',
      data: {
        id: 'timezone',
        key: 'timezone',
        value: 'Asia/Kolkata',
        description: 'Default timezone',
        category: 'system',
        dataType: 'string',
      },
    });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const wrapper = ({ children }: { children: React.ReactNode }) => createElement(QueryClientProvider, { client: queryClient }, children);
    const { result } = renderHook(() => useSuperadminPlatformConfigurationSettingsGeneralUpdateMutation(), { wrapper });
    await act(async () => { await result.current.updateSetting({ id: 'timezone', value: 'Asia/Kolkata' }); });
    expect(settingsApi.updateSetting).toHaveBeenCalledWith('timezone', { value: 'Asia/Kolkata' }, expect.any(String));
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: SUPERADMIN_PLATFORM_CONFIGURATION_SETTINGS_QUERY_KEYS.scopedAll({
        tenantId: 'tenant-1',
        userId: 'sa-1',
        role: 'SUPERADMIN',
      }),
    });
    expect(result.current.isUpdating).toBe(false);
  });

  it('uses distinct keys for different rows and changed values while retaining a failed intent key for retry', async () => {
    const failure = new Error('network');
    vi.mocked(settingsApi.updateSetting)
      .mockRejectedValueOnce(failure)
      .mockResolvedValue({
        success: true,
        message: 'Saved',
        requestId: 'req-save-2',
        data: {
          id: 'timezone',
          key: 'timezone',
          value: 'UTC',
          description: 'Default timezone',
          category: 'system',
          dataType: 'string',
        },
      });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    const wrapper = ({ children }: { children: React.ReactNode }) => createElement(QueryClientProvider, { client: queryClient }, children);
    const { result } = renderHook(() => useSuperadminPlatformConfigurationSettingsGeneralUpdateMutation(), { wrapper });
    let firstKey = '';
    await act(async () => { try { await result.current.updateSetting({ id: 'timezone', value: 'Asia/Kolkata' }); } catch { /* expected retryable failure */ } });
    firstKey = vi.mocked(settingsApi.updateSetting).mock.calls[0]![2];
    await act(async () => { await result.current.updateSetting({ id: 'timezone', value: 'Asia/Kolkata' }); });
    const retryKey = vi.mocked(settingsApi.updateSetting).mock.calls[1]![2];
    await act(async () => { await result.current.updateSetting({ id: 'timezone', value: 'UTC' }); });
    const changedKey = vi.mocked(settingsApi.updateSetting).mock.calls[2]![2];
    await act(async () => { await result.current.updateSetting({ id: 'currency', value: 'INR' }); });
    const otherRowKey = vi.mocked(settingsApi.updateSetting).mock.calls[3]![2];
    expect(retryKey).toBe(firstKey);
    expect(changedKey).not.toBe(firstKey);
    expect(otherRowKey).not.toBe(changedKey);
  });
});
