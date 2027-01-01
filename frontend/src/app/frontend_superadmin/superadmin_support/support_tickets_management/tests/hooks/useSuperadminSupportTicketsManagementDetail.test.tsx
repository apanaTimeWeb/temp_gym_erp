import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { describe, expect, it, vi } from 'vitest';

import { ticketsApi } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/api/superadmin_support_tickets_management_api_crud.api';
import { useSuperadminSupportTicketsManagementDetail } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/hooks/useSuperadminSupportTicketsManagementDetail';
import { MOCK_TICKETS } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/mocks/fixtures/SuperadminSupportTicketsManagementMockData';

import type { ReactNode } from 'react';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => false, user: { id: 'sa-1', name: 'Root', email: 'r@t.com', role: 'SUPERADMIN', tenantId: 'platform' } }),
}));
vi.mock('@/app/frontend_superadmin/superadmin_support/support_tickets_management/api/superadmin_support_tickets_management_api_crud.api', () => ({ ticketsApi: { fetchTicketById: vi.fn() } }));

describe('useSuperadminSupportTicketsManagementDetail', () => {
  it('preserves successful ticket response data', async () => {
    const ticket = MOCK_TICKETS[0]!;
    vi.mocked(ticketsApi.fetchTicketById).mockResolvedValue({ success: true, message: 'Loaded', data: ticket, requestId: 'req-1' });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSuperadminSupportTicketsManagementDetail('ticket-1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.data).toEqual(ticket);
  });

  it('treats a resolved API failure envelope as a masked query error', async () => {
    vi.mocked(ticketsApi.fetchTicketById).mockResolvedValue({
      success: false,
      message: 'SELECT * FROM tickets failed',
      data: null,
      errorCode: 'TEST_FAILURE',
      statusCode: StatusCodes.SERVICE_UNAVAILABLE,
      requestId: 'test-ticket',
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSuperadminSupportTicketsManagementDetail('ticket-1'), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect((result.current.error as Error)?.message).toBe('The request could not be completed.');
    expect(result.current.data).toBeUndefined();
    expect(ticketsApi.fetchTicketById).toHaveBeenCalledWith('ticket-1');
  });
});
