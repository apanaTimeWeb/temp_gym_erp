import { createElement } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { usePermissions } from '@/lib/usePermissions';

import { settingsApi } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/api/superadmin_platform_configuration_settings_general.api';
import { SUPERADMIN_PLATFORM_CONFIGURATION_SETTINGS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/api/superadmin_platform_configuration_settings_general.query_keys';
import { useSuperadminPlatformConfigurationSettingsGeneralPage } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/hooks/useSuperadminPlatformConfigurationSettingsGeneralPage';

import type { ReactNode } from 'react';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) =>
    key === 'ui.platform_settings_could_not_be_loaded_00f9abd2'
      ? 'Platform settings could not be loaded.'
      : key,
}));
vi.mock('@/lib/usePermissions', () => ({ usePermissions: vi.fn() }));
vi.mock('@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/api/superadmin_platform_configuration_settings_general.api', () => ({ settingsApi: { fetchSettings: vi.fn() } }));
vi.mock('@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/hooks/useSuperadminPlatformConfigurationSettingsGeneralUpdateMutation', () => ({
  useSuperadminPlatformConfigurationSettingsGeneralUpdateMutation: () => ({ updateSetting: vi.fn(), isUpdating: false, updateError: null, variables: undefined }),
}));

describe('useSuperadminPlatformConfigurationSettingsGeneralPage', () => {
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

  it('loads settings through scoped TanStack Query and redacts secret values', async () => {
    vi.mocked(settingsApi.fetchSettings).mockResolvedValue({
      success: true,
      message: 'Loaded',
      requestId: 'req-settings-load',
      data: [
        { id: 'theme', key: 'theme', value: 'dark', description: 'Theme mode', category: 'system', dataType: 'string' },
        { id: 'stripe-secret', key: 'STRIPE_WEBHOOK_SECRET', value: 'whsec_sensitive-server-value', description: 'Webhook secret', category: 'integrations', dataType: 'string' },
      ],
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
    const { result } = renderHook(() => useSuperadminPlatformConfigurationSettingsGeneralPage(), { wrapper });
    await waitFor(() => expect(result.current.query.isPending).toBe(false));
    expect(settingsApi.fetchSettings).toHaveBeenCalledTimes(1);
    expect(result.current.query.data?.data).toEqual([
      { id: 'theme', key: 'theme', value: 'dark', description: 'Theme mode', category: 'system', dataType: 'string' },
      { id: 'stripe-secret', key: 'STRIPE_WEBHOOK_SECRET', value: '', description: 'Webhook secret', category: 'integrations', dataType: 'string' },
    ]);
    expect(JSON.stringify(result.current.query.data)).not.toContain('whsec_sensitive-server-value');
    expect(
      client.getQueryData(
        SUPERADMIN_PLATFORM_CONFIGURATION_SETTINGS_QUERY_KEYS.scopedAll({
          tenantId: 'tenant-1',
          userId: 'sa-1',
          role: 'SUPERADMIN',
        }),
      ),
    ).toBeDefined();
    expect(result.current.updateSetting).toEqual(expect.any(Function));
  });

  it('treats a resolved API failure envelope as a query error', async () => {
    vi.mocked(settingsApi.fetchSettings).mockResolvedValue({
      success: false,
      message: 'settings unavailable',
      data: null,
      errorCode: 'TEST_FAILURE',
      statusCode: StatusCodes.SERVICE_UNAVAILABLE,
      requestId: 'test-settings',
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
    const { result } = renderHook(() => useSuperadminPlatformConfigurationSettingsGeneralPage(), { wrapper });
    await waitFor(() => expect(result.current.query.isError).toBe(true));
    expect(result.current.query.data).toBeUndefined();
  });

  it('masks unsafe SQL strings in 4xx domain errors', async () => {
    vi.mocked(settingsApi.fetchSettings).mockResolvedValue({
      success: false,
      message: 'SELECT * FROM platform_settings WHERE secret = 1',
      data: null,
      errorCode: 'BAD_REQUEST',
      statusCode: StatusCodes.BAD_REQUEST,
      requestId: 'req-sql-leak',
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
    const { result } = renderHook(() => useSuperadminPlatformConfigurationSettingsGeneralPage(), { wrapper });
    await waitFor(() => expect(result.current.query.isError).toBe(true));
    expect(result.current.query.error?.message).toBe('Platform settings could not be loaded.');
  });
});
