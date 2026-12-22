import { createElement } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ticketsApi } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/api/superadmin_support_tickets_management_api_crud.api';
import { SUPERADMIN_SUPPORT_TICKETS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/api/superadmin_support_tickets_management.query_keys';
import { useSuperadminSupportTicketsManagement } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/hooks/useSuperadminSupportTicketsManagement';
import { MOCK_TICKETS } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/mocks/fixtures/SuperadminSupportTicketsManagementMockData';

import type { ReactNode } from 'react';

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
vi.mock('@/hooks/useDebouncedValue', () => ({ useDebouncedValue: (value: string) => value }));
vi.mock(
  '@/app/frontend_superadmin/superadmin_support/support_tickets_management/state/useSuperadminSupportTicketsManagementStore',
  () => ({
    useSuperadminSupportTicketsManagementStore: () => ({
      search: '',
      statusFilter: 'ALL',
      priorityFilter: 'ALL',
      currentPage: 1,
    }),
  }),
);
vi.mock(
  '@/app/frontend_superadmin/superadmin_support/support_tickets_management/api/superadmin_support_tickets_management_api_crud.api',
  () => ({ ticketsApi: { fetchTickets: vi.fn() } }),
);

describe('useSuperadminSupportTicketsManagement', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUser = { id: 'sa-1', name: 'Root Admin', email: 'root@gymsmart.test', role: 'SUPERADMIN', tenantId: 'platform' };
  });

  it('propagates list query state under scoped query keys and exposes paginated results', async () => {
    vi.mocked(ticketsApi.fetchTickets).mockResolvedValue({
      success: true,
      message: 'Loaded',
      requestId: 'req-1',
      data: MOCK_TICKETS,
      meta: { total: MOCK_TICKETS.length, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
    const { result } = renderHook(() => useSuperadminSupportTicketsManagement(), { wrapper });
    await waitFor(() => expect(result.current.isPending).toBe(false));
    expect(ticketsApi.fetchTickets).toHaveBeenCalledWith({ page: '1', limit: '10' });
    expect(
      client.getQueryState(
        SUPERADMIN_SUPPORT_TICKETS_QUERY_KEYS.scopedList(
          { tenantId: 'platform', userId: 'sa-1', role: 'SUPERADMIN' },
          { page: '1', limit: '10' },
        ),
      )?.status,
    ).toBe('success');
    expect(result.current.paginatedTickets).toHaveLength(MOCK_TICKETS.length);
    expect(result.current.totalPages).toBe(1);
    expect(result.current.refetch).toBeTypeOf('function');
  });

  it('does not leak cached tickets across different actor/tenant scopes via placeholderData', async () => {
    vi.mocked(ticketsApi.fetchTickets).mockResolvedValueOnce({
      success: true,
      message: 'Loaded',
      requestId: 'req-1',
      data: MOCK_TICKETS,
      meta: { total: MOCK_TICKETS.length, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
    const { result, rerender } = renderHook(() => useSuperadminSupportTicketsManagement(), { wrapper });
    await waitFor(() => expect(result.current.paginatedTickets.length).toBeGreaterThan(0));

    let resolveNext: ((val: Awaited<ReturnType<typeof ticketsApi.fetchTickets>>) => void) | undefined;
    vi.mocked(ticketsApi.fetchTickets).mockImplementationOnce(
      () => new Promise((resolve) => { resolveNext = resolve; }),
    );
    mockUser = { id: 'sa-2', name: 'Other', email: 'other@gymsmart.test', role: 'SUPERADMIN', tenantId: 'tenant-b' };
    rerender();
    expect(result.current.paginatedTickets).toEqual([]);
    expect(result.current.isPending).toBe(true);

    act(() => {
      resolveNext?.({
        success: true,
        message: 'Loaded',
        requestId: 'req-2',
        data: [],
        meta: { total: 0, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
      });
    });
    await waitFor(() => expect(result.current.isPending).toBe(false));
  });
});
