import { createElement } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, act, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { broadcastsApi } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/api/superadmin_communication_broadcasts_campaigns.api';
import { SUPERADMIN_COMMUNICATION_BROADCASTS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/api/superadmin_communication_broadcasts_campaigns.query_keys';
import { useSuperadminCommunicationBroadcastsCampaignsData } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/hooks/useSuperadminCommunicationBroadcastsCampaignsData';
import { MOCK_SUPERADMIN_COMMUNICATION_BROADCASTS } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/mocks/fixtures/SuperadminCommunicationBroadcastsCampaignsMockFixtures';

import type { ReactNode } from 'react';

const params: Record<string, string> = {};
const setParam = vi.fn((key: string, value: string) => { params[key] = value; });
const setParams = vi.fn((updates: Record<string, string>) => { Object.assign(params, updates); });
let mockUser: { id: string; name: string; email: string; role: string; tenantId?: string } | null = {
  id: 'sa-1',
  name: 'Root Admin',
  email: 'root@gymsmart.test',
  role: 'SUPERADMIN',
  tenantId: 'platform',
};

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => false, user: mockUser }),
}));
vi.mock('@/hooks/useUrlState', () => ({ useUrlState: () => ({ getParam: (key: string, fallback: string) => params[key] ?? fallback, setParam, setParams }) }));
vi.mock('@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/api/superadmin_communication_broadcasts_campaigns.api', () => ({ broadcastsApi: { fetchBroadcasts: vi.fn(), fetchTenants: vi.fn() } }));

describe('useSuperadminCommunicationBroadcastsCampaignsData', () => {
  beforeEach(() => {
    Object.keys(params).forEach((key) => delete params[key]);
    mockUser = { id: 'sa-1', name: 'Root Admin', email: 'root@gymsmart.test', role: 'SUPERADMIN', tenantId: 'platform' };
    vi.clearAllMocks();
  });

  it('builds server-side list params under scoped query keys and exposes broadcast/tenant data', async () => {
    vi.mocked(broadcastsApi.fetchBroadcasts).mockResolvedValue({
      success: true,
      message: 'Loaded',
      requestId: 'req-1',
      data: [MOCK_SUPERADMIN_COMMUNICATION_BROADCASTS[0]!],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    });
    vi.mocked(broadcastsApi.fetchTenants).mockResolvedValue({
      success: true,
      message: 'Loaded',
      requestId: 'req-2',
      data: [{ id: 'gym-1', name: 'Gym One', ownerName: 'Owner', phone: '9000000001' }],
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
    const { result } = renderHook(() => useSuperadminCommunicationBroadcastsCampaignsData(), { wrapper });
    await waitFor(() => expect(result.current.status).not.toBe('pending'));
    expect(broadcastsApi.fetchBroadcasts).toHaveBeenCalledWith({ page: '1', limit: '10' });
    expect(
      client.getQueryState(
        SUPERADMIN_COMMUNICATION_BROADCASTS_QUERY_KEYS.scopedList(
          { tenantId: 'platform', userId: 'sa-1', role: 'SUPERADMIN' },
          { page: '1', limit: '10' },
        ),
      )?.status,
    ).toBe('success');
    expect(result.current.broadcasts).toHaveLength(1);
    act(() => result.current.setCurrentPage(2));
    expect(setParam).toHaveBeenCalledWith('page', '2');
  });

  it('does not leak cached broadcasts across different actor/tenant scopes via placeholderData', async () => {
    vi.mocked(broadcastsApi.fetchBroadcasts).mockResolvedValueOnce({
      success: true,
      message: 'Loaded',
      requestId: 'req-1',
      data: [MOCK_SUPERADMIN_COMMUNICATION_BROADCASTS[0]!],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    });
    vi.mocked(broadcastsApi.fetchTenants).mockResolvedValue({
      success: true,
      message: 'Loaded',
      requestId: 'req-2',
      data: [],
    });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
    const { result, rerender } = renderHook(() => useSuperadminCommunicationBroadcastsCampaignsData(), { wrapper });
    await waitFor(() => expect(result.current.broadcasts).toHaveLength(1));

    let resolveNext: ((val: Awaited<ReturnType<typeof broadcastsApi.fetchBroadcasts>>) => void) | undefined;
    vi.mocked(broadcastsApi.fetchBroadcasts).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveNext = resolve;
        }),
    );

    mockUser = { id: 'sa-2', name: 'Other Admin', email: 'other@gymsmart.test', role: 'SUPERADMIN', tenantId: 'tenant-b' };
    rerender();

    expect(result.current.broadcasts).toEqual([]);
    expect(result.current.status).toBe('pending');

    act(() => {
      resolveNext?.({
        success: true,
        message: 'Loaded',
        requestId: 'req-3',
        data: [],
        meta: { total: 0, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
      });
    });
    await waitFor(() => expect(result.current.status).not.toBe('pending'));
  });
});
