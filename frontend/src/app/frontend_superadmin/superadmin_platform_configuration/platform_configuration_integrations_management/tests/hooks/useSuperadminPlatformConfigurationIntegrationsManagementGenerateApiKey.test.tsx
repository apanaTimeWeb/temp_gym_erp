import { createElement } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, act, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { usePermissions } from '@/lib/usePermissions';

import { generateSuperadminApiKey } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/api/superadmin_platform_configuration_integrations_management_api_crud.api';
import { SUPERADMIN_PLATFORM_CONFIGURATION_INTEGRATIONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/api/superadmin_platform_configuration_integrations_management.query_keys';
import { useSuperadminPlatformConfigurationIntegrationsManagementGenerateApiKey } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/hooks/useSuperadminPlatformConfigurationIntegrationsManagementGenerateApiKey';

import type { SuperadminGenerateApiKeyResult } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/types/superadmin_platform_configuration_integrations_management_generate_api_key.types';
import type { ApiResponse } from '@/lib/api';
import type { ReactNode } from 'react';

vi.mock('@/lib/usePermissions', () => ({ usePermissions: vi.fn() }));
vi.mock('@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/api/superadmin_platform_configuration_integrations_management_api_crud.api', () => ({
  generateSuperadminApiKey: vi.fn(),
}));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/toast', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

describe('useSuperadminPlatformConfigurationIntegrationsManagementGenerateApiKey', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(usePermissions).mockReturnValue({
      can: () => false,
      user: { id: 'sa-1', name: 'SA', email: 'sa@example.com', role: 'SUPERADMIN', tenantId: 'tenant-1' },
    });
  });

  it('calls the module API with the validated payload, idempotency key, and scoped invalidation', async () => {
    const generatedResponse: ApiResponse<SuperadminGenerateApiKeyResult> = {
      success: true,
      message: 'Generated',
      data: { key: { id: 'key-1', tenant: 'Tenant 1', label: 'Test key', status: 'ACTIVE', lastUsed: null, rateLimit: '120/min' }, secretKey: 'secret' },
      requestId: 'req-1',
    };
    vi.mocked(generateSuperadminApiKey).mockResolvedValue(generatedResponse);
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const invalidateSpy = vi.spyOn(client, 'invalidateQueries');
    const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
    const { result } = renderHook(() => useSuperadminPlatformConfigurationIntegrationsManagementGenerateApiKey(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({ payload: { label: 'Test key', tenantId: 't1', scopes: ['READ'] }, idempotencyKey: 'intent-1' });
    });
    await waitFor(() => expect(generateSuperadminApiKey).toHaveBeenCalledWith({ label: 'Test key', tenantId: 't1', scopes: ['READ'] }, 'intent-1'));
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: SUPERADMIN_PLATFORM_CONFIGURATION_INTEGRATIONS_QUERY_KEYS.scopedOverview({
        tenantId: 'tenant-1',
        userId: 'sa-1',
        role: 'SUPERADMIN',
      }),
    });
  });
});
