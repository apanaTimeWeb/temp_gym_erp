import { createElement } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { superadminDashboardApi } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/api/superadmin_dashboard_overview.api';
import { SUPERADMIN_DASHBOARD_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/api/superadmin_dashboard_overview.query_keys';
import { useSuperadminDashboardOverviewMain } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/hooks/useSuperadminDashboardOverviewMain';
import { MOCK_SUPERADMIN_DASHBOARD_DATA } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/mocks/fixtures/SuperadminDashboardOverviewMockFixtures';

import type { SuperadminDashboardApiData } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/types/superadmin_dashboard_overview.types';
import type { ApiResponse } from '@/lib/api';

const TEST_REQUEST_ID = '11111111-2222-4333-8444-555555555555';
let params = new URLSearchParams();
let mockUser: { id?: string; tenantId?: string } | null = { id: 'sa-1', tenantId: 'platform-1' };

vi.mock('next-intl', () => ({
    useTranslations: () => (key: string) => key,
}));
vi.mock('next/navigation', () => ({
    useSearchParams: vi.fn(() => params),
}));
vi.mock('@/lib/usePermissions', () => ({
    usePermissions: () => ({ can: () => false, user: mockUser }),
}));
vi.mock('@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/api/superadmin_dashboard_overview.api', () => ({
    superadminDashboardApi: { fetchDashboard: vi.fn() },
}));

function createWrapper() {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return function Wrapper({ children }: { children: React.ReactNode }) {
        return createElement(QueryClientProvider, { client: queryClient }, children);
    };
}

describe('useSuperadminDashboardOverviewMain', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        params = new URLSearchParams();
        mockUser = { id: 'sa-1', tenantId: 'platform-1' };
        vi.mocked(superadminDashboardApi.fetchDashboard).mockResolvedValue({
            success: true,
            message: 'Dashboard loaded',
            data: MOCK_SUPERADMIN_DASHBOARD_DATA,
            requestId: TEST_REQUEST_ID,
        } satisfies ApiResponse<SuperadminDashboardApiData>);
    });

    it('loads the default dashboard range from the real query path', async () => {
        const { result } = renderHook(() => useSuperadminDashboardOverviewMain(), { wrapper: createWrapper() });
        await waitFor(() => expect(result.current.isPending).toBe(false));
        expect(result.current.timeRange).toBe('this_month');
        expect(result.current.apiData).toEqual(MOCK_SUPERADMIN_DASHBOARD_DATA);
        expect(superadminDashboardApi.fetchDashboard).toHaveBeenCalledWith({ range: 'this_month' });
    });

    it('preserves custom date parameters and tenant/user scope in the query key', async () => {
        params = new URLSearchParams({ range: 'custom', startDate: '2024-01-01', endDate: '2024-01-31' });
        const { result } = renderHook(() => useSuperadminDashboardOverviewMain(), { wrapper: createWrapper() });
        await waitFor(() => expect(result.current.isPending).toBe(false));
        expect(superadminDashboardApi.fetchDashboard).toHaveBeenCalledWith({ range: 'custom', startDate: '2024-01-01', endDate: '2024-01-31' });
        expect(SUPERADMIN_DASHBOARD_QUERY_KEYS.byRange('custom', '2024-01-01', '2024-01-31', { tenantId: 'platform-1', userId: 'sa-1' })).toEqual([
            'superadmin_dashboard', 'dashboard', 'platform-1', 'all', 'sa-1', 'custom', '2024-01-01', '2024-01-31',
        ]);
    });

    it('surfaces loading and error states from the actual Query lifecycle', async () => {
        let resolve!: (value: ApiResponse<SuperadminDashboardApiData>) => void;
        vi.mocked(superadminDashboardApi.fetchDashboard).mockReturnValueOnce(new Promise<ApiResponse<SuperadminDashboardApiData>>((res) => { resolve = res; }));
        const { result } = renderHook(() => useSuperadminDashboardOverviewMain(), { wrapper: createWrapper() });
        expect(result.current.isPending).toBe(true);
        resolve({ success: true, message: 'ok', data: MOCK_SUPERADMIN_DASHBOARD_DATA, requestId: TEST_REQUEST_ID });
        await waitFor(() => expect(result.current.isPending).toBe(false));

        vi.mocked(superadminDashboardApi.fetchDashboard).mockRejectedValueOnce(new Error('dashboard-api-failed'));
        const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        const Wrapper = ({ children }: { children: React.ReactNode }) => createElement(QueryClientProvider, { client }, children);
        params = new URLSearchParams({ range: 'custom', startDate: '2025-01-01', endDate: '2025-01-31' });
        const errorHook = renderHook(() => useSuperadminDashboardOverviewMain(), { wrapper: Wrapper });
        await waitFor(() => expect(errorHook.result.current.isError).toBe(true));
    });

    it('treats a resolved API failure envelope as an error rather than dashboard data', async () => {
        vi.mocked(superadminDashboardApi.fetchDashboard).mockResolvedValue({
            success: false,
            message: 'dashboard unavailable',
            data: null,
            error: 'SERVICE_UNAVAILABLE',
            errorCode: 'TEST_FAILURE',
            statusCode: StatusCodes.SERVICE_UNAVAILABLE,
            requestId: TEST_REQUEST_ID,
        });
        const { result } = renderHook(() => useSuperadminDashboardOverviewMain(), { wrapper: createWrapper() });
        await waitFor(() => expect(result.current.isError).toBe(true));
        expect(result.current.apiData).toBeUndefined();
    });
});
