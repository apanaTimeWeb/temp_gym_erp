import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import SuperadminSupportTicketsDetailModal from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/components/tickets_management_modals/SuperadminSupportTicketsManagementDetailModal';
import { useSuperadminSupportTicketsManagementDetail } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/hooks/useSuperadminSupportTicketsManagementDetail';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/app/frontend_superadmin/superadmin_support/support_tickets_management/hooks/useSuperadminSupportTicketsManagementDetail');

type DetailQueryResult = ReturnType<typeof useSuperadminSupportTicketsManagementDetail>;

describe('SuperadminSupportTicketsDetailModal', () => {
  it('shows retry feedback when ticket detail fails to load', () => {
    const refetch = vi.fn() as DetailQueryResult['refetch'];
    vi.mocked(useSuperadminSupportTicketsManagementDetail).mockReturnValue({
      isPending: false,
      isError: true,
      data: undefined,
      refetch,
    } as unknown as DetailQueryResult);
    render(<SuperadminSupportTicketsDetailModal ticketId="ticket-1" onClose={vi.fn()} onReply={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'actions.retry' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('does not render when no ticket is selected', () => {
    vi.mocked(useSuperadminSupportTicketsManagementDetail).mockReturnValue({
      isPending: false,
      isError: false,
      data: undefined,
      refetch: vi.fn() as DetailQueryResult['refetch'],
    } as unknown as DetailQueryResult);
    render(<SuperadminSupportTicketsDetailModal ticketId={null} onClose={vi.fn()} onReply={vi.fn()} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('marks internal notes distinctly from public replies', () => {
    vi.mocked(useSuperadminSupportTicketsManagementDetail).mockReturnValue({
      isPending: false,
      isError: false,
      data: {
        success: true,
        data: {
          id: 'ticket-1',
          tenantId: 'gym-1',
          tenantName: 'Test Gym',
          subject: 'Test',
          description: 'Desc',
          status: 'OPEN',
          priority: 'HIGH',
          createdAt: '2026-12-23T08:00:00Z',
          messages: [
            { id: 'm1', senderId: 'u1', senderName: 'SA', senderRole: 'SUPERADMIN', content: 'Private internal memo', isInternalNote: true, createdAt: '2026-12-23T08:00:00Z' },
            { id: 'm2', senderId: 'u1', senderName: 'SA', senderRole: 'SUPERADMIN', content: 'Public answer', isInternalNote: false, createdAt: '2026-12-23T08:01:00Z' },
          ],
        },
      },
      refetch: vi.fn() as DetailQueryResult['refetch'],
    } as unknown as DetailQueryResult);

    render(<SuperadminSupportTicketsDetailModal ticketId="ticket-1" onClose={vi.fn()} onReply={vi.fn()} />);
    expect(screen.getByTestId('superadmin_support_tickets-message-internal')).toHaveTextContent('ui.internal_note_badge');
    expect(screen.getByTestId('superadmin_support_tickets-message-public')).not.toHaveTextContent('ui.internal_note_badge');
  });
});
