import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import SuperadminCommunicationBroadcastsTable from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/components/broadcasts_campaigns_table/SuperadminCommunicationBroadcastsCampaignsTable';
import { MOCK_SUPERADMIN_COMMUNICATION_BROADCASTS } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/mocks/fixtures/SuperadminCommunicationBroadcastsCampaignsMockFixtures';

const mockConfirm = vi.fn();

vi.mock('next-intl', () => ({
  useLocale: () => 'en-IN',
  useTranslations: () => (key: string, values?: Record<string, string | number>) =>
    values ? `${key} ${JSON.stringify(values)}` : key,
}));

vi.mock('@/components/ui/CopyButton', () => ({
  default: ({ label }: { label: string }) => <button type="button">{label}</button>,
}));

vi.mock('@/components/ui/Feedback/ConfirmProvider', () => ({
  useConfirm: () => ({ confirm: mockConfirm }),
}));

vi.mock('@/components/ui/Pagination', () => ({
  default: ({ currentPage, totalPages }: { currentPage: number; totalPages: number }) => (
    <div data-testid="mock-pagination">{`${currentPage}/${totalPages}`}</div>
  ),
}));

describe('SuperadminCommunicationBroadcastsCampaignsTable', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockConfirm.mockResolvedValue(true);
  });

  it('renders empty state CTA when broadcasts list is empty', () => {
    const onCreateClick = vi.fn();
    render(
      <SuperadminCommunicationBroadcastsTable
        broadcasts={[]}
        onSend={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onCreateClick={onCreateClick}
        currentPage={1}
        totalPages={1}
        onPageChange={vi.fn()}
      />,
    );
    const createButtons = screen.getAllByTestId(
      'superadmin_communication_broadcasts-superadmin-broadcasts-empty-state-state-create-first-broadcast',
    );
    fireEvent.click(createButtons[0]!);
    expect(onCreateClick).toHaveBeenCalledTimes(1);
  });

  it('renders desktop table and mobile card stack and requires confirmation before deleting', async () => {
    const onSend = vi.fn();
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    const draftBroadcast = MOCK_SUPERADMIN_COMMUNICATION_BROADCASTS.find((b) => b.status === 'DRAFT')!;

    render(
      <SuperadminCommunicationBroadcastsTable
        broadcasts={[draftBroadcast]}
        onSend={onSend}
        onEdit={onEdit}
        onDelete={onDelete}
        onCreateClick={vi.fn()}
        currentPage={1}
        totalPages={2}
        onPageChange={vi.fn()}
      />,
    );

    expect(screen.getByTestId('superadmin_communication_broadcasts-mobile-card-list')).toBeInTheDocument();
    expect(screen.getByTestId(`superadmin-broadcast-row-${draftBroadcast.id}`)).toBeInTheDocument();

    fireEvent.click(
      screen.getByTestId(
        'superadmin_communication_broadcasts-superadmin-broadcasts-table-broadcasts-table-send-now',
      ),
    );
    expect(onSend).toHaveBeenCalledWith(draftBroadcast.id);

    fireEvent.click(
      screen.getByTestId(
        'superadmin_communication_broadcasts-superadmin-broadcasts-table-broadcasts-table-edit-broadcast',
      ),
    );
    expect(onEdit).toHaveBeenCalledWith(draftBroadcast);

    fireEvent.click(
      screen.getByTestId(
        'superadmin_communication_broadcasts-superadmin-broadcasts-table-broadcasts-table-delete-broadcast',
      ),
    );
    await waitFor(() => expect(onDelete).toHaveBeenCalledWith(draftBroadcast.id));
  });
});
