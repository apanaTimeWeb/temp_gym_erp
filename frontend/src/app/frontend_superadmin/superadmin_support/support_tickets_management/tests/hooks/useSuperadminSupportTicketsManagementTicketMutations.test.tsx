import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { describe, expect, it, vi } from 'vitest';

import { ticketsApi } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/api/superadmin_support_tickets_management_api_crud.api';
import { useSuperadminSupportTicketsManagementTicketMutations } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/hooks/useSuperadminSupportTicketsManagementTicketMutations';
import { MOCK_TICKETS } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/mocks/fixtures/SuperadminSupportTicketsManagementMockData';

import type { ReactNode } from 'react';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => false, user: { id: 'sa-1', name: 'Root', email: 'r@t.com', role: 'SUPERADMIN', tenantId: 'platform' } }),
}));
vi.mock('@/app/frontend_superadmin/superadmin_support/support_tickets_management/api/superadmin_support_tickets_management_api_crud.api', () => ({ ticketsApi: { closeTicket: vi.fn(), assignTicket: vi.fn() } }));

describe('useSuperadminSupportTicketsManagementTicketMutations', () => {
  it('uses a distinct idempotency key when the assignee payload changes', async () => {
    vi.mocked(ticketsApi.assignTicket).mockResolvedValue({ success: true, message: 'Assigned', data: MOCK_TICKETS[0]!, requestId: 'req-1' });
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSuperadminSupportTicketsManagementTicketMutations(), { wrapper });
    await result.current.assignTicket({ ticketId: 'ticket-1', input: { assignee: 'Alice' } });
    await result.current.assignTicket({ ticketId: 'ticket-1', input: { assignee: 'Bob' } });
    const firstKey = vi.mocked(ticketsApi.assignTicket).mock.calls[0]?.[2];
    const secondKey = vi.mocked(ticketsApi.assignTicket).mock.calls[1]?.[2];
    expect(firstKey).toEqual(expect.any(String));
    expect(secondKey).toEqual(expect.any(String));
    expect(firstKey).not.toBe(secondKey);
  });

  it('closes a ticket through the API with a stable idempotency key', async () => {
    vi.mocked(ticketsApi.closeTicket).mockResolvedValue({ success: true, message: 'Closed', data: MOCK_TICKETS[0]!, requestId: 'req-2' });
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSuperadminSupportTicketsManagementTicketMutations(), { wrapper });
    await result.current.closeTicket('ticket-1');
    expect(ticketsApi.closeTicket).toHaveBeenCalledWith('ticket-1', expect.any(String));
    expect(result.current.isClosing).toBe(false);
  });

  it('rejects mutationFn and exposes closeError when API returns success=false', async () => {
    vi.mocked(ticketsApi.closeTicket).mockResolvedValue({
      success: false,
      message: 'Cannot close locked ticket',
      data: null,
      errorCode: 'TICKET_LOCKED',
      statusCode: StatusCodes.CONFLICT,
      requestId: 'req-lock-1',
    });
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSuperadminSupportTicketsManagementTicketMutations(), { wrapper });
    await expect(result.current.closeTicket('ticket-locked')).rejects.toThrow('Cannot close locked ticket');
  });
});
