// RESPONSIBILITY: Renders the useSuperadminPlatformConfigurationIntegrationsManagementPage.test UI for the integrations feature. Business/data orchestration is delegated to module-owned hooks.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { usePermissions } from '@/lib/usePermissions';

import { fetchIntegrations } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/api/superadmin_platform_configuration_integrations_management_api_crud.api';
import { SUPERADMIN_PLATFORM_CONFIGURATION_INTEGRATIONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/api/superadmin_platform_configuration_integrations_management.query_keys';
import { useSuperadminPlatformConfigurationIntegrationsManagementPage } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/hooks/useSuperadminPlatformConfigurationIntegrationsManagementPage';
import { SUPERADMIN_PLATFORM_CONFIGURATION_INTEGRATIONS_MOCK_FIXTURE } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/mocks/fixtures/SuperadminPlatformConfigurationIntegrationsManagementMockFixtures';

import type { ReactNode } from 'react';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/usePermissions', () => ({ usePermissions: vi.fn() }));
vi.mock('@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/api/superadmin_platform_configuration_integrations_management_api_crud.api', () => ({ fetchIntegrations: vi.fn() }));
const mockedFetch = vi.mocked(fetchIntegrations);
describe('useSuperadminPlatformConfigurationIntegrationsManagementPage integration', () => {
    let queryClient: QueryClient;
    function TestQueryProvider({ children }: {
        children: ReactNode;
    }) {
        return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
    }
    beforeEach(() => {
        queryClient = new QueryClient({
            defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
        });
        mockedFetch.mockReset();
        vi.mocked(usePermissions).mockReturnValue({
          can: () => false,
          user: { id: 'sa-1', name: 'SA', email: 'sa@example.com', role: 'SUPERADMIN', tenantId: 'tenant-1' },
        });
    });
    it('delivers API response data through scoped TanStack Query', async () => {
        mockedFetch.mockResolvedValue({
            success: true,
            message: 'Loaded successfully.',
            data: SUPERADMIN_PLATFORM_CONFIGURATION_INTEGRATIONS_MOCK_FIXTURE,
            requestId: 'req-1',
        });
        const { result } = renderHook(() => useSuperadminPlatformConfigurationIntegrationsManagementPage(), { wrapper: TestQueryProvider });
        await waitFor(() => expect(result.current.data).toEqual(SUPERADMIN_PLATFORM_CONFIGURATION_INTEGRATIONS_MOCK_FIXTURE));
        expect(mockedFetch).toHaveBeenCalledTimes(1);
        expect(
          queryClient.getQueryData(
            SUPERADMIN_PLATFORM_CONFIGURATION_INTEGRATIONS_QUERY_KEYS.scopedOverview({
              tenantId: 'tenant-1',
              userId: 'sa-1',
              role: 'SUPERADMIN',
            }),
          ),
        ).toBeDefined();
        expect(result.current.isError).toBe(false);
    });
    it('exposes request failures through the query state', async () => {
        mockedFetch.mockRejectedValue(new Error('network failure'));
        const { result } = renderHook(() => useSuperadminPlatformConfigurationIntegrationsManagementPage(), { wrapper: TestQueryProvider });
        await waitFor(() => expect(result.current.isError).toBe(true));
        expect(result.current.data).toBeNull();
    });

    it('treats a resolved API failure envelope as a query error', async () => {
        mockedFetch.mockResolvedValue({
          success: false,
          message: 'integrations unavailable',
          data: null,
          errorCode: 'TEST_FAILURE',
          statusCode: StatusCodes.SERVICE_UNAVAILABLE,
          requestId: 'test-integrations',
        });
        const { result } = renderHook(() => useSuperadminPlatformConfigurationIntegrationsManagementPage(), { wrapper: TestQueryProvider });
        await waitFor(() => expect(result.current.isError).toBe(true));
        expect(result.current.data).toBeNull();
    });
});
