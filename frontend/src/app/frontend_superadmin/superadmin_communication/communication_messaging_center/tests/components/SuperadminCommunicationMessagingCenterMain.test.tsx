import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import SuperadminCommunicationMessagingCenterMain from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/components/messaging_center_main/SuperadminCommunicationMessagingCenterMain';
import { SUPERADMIN_COMMUNICATION_MESSAGING_ALL_FILTER } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/constants/superadmin_communication_messaging_center.constants';
import type { SuperadminCommunicationMessagingAllFilter } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/types/superadmin_communication_messaging_center.types';

const mockReplace = vi.fn();
const mockViewModel = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => 'en-IN',
}));

vi.mock('@/components/ui/Feedback/ConfirmProvider', () => ({
  useConfirm: () => ({ confirm: vi.fn().mockResolvedValue(true) }),
}));

vi.mock(
  '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/components/messaging_center_forms_and_filters/SuperadminCommunicationMessagingCenterDateRangePicker',
  () => ({
    default: () => <div data-testid="mock-date-range-picker" />,
  })
);

vi.mock(
  '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/components/messaging_center_tabs/SuperadminCommunicationMessagingCenterPublicLeadsPanel',
  () => ({
    SuperadminCommunicationMessagingCenterPublicLeadsPanel: () => <div data-testid="mock-public-leads-panel" />,
  })
);

vi.mock(
  '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/hooks/useSuperadminCommunicationMessagingCenterMainViewModel',
  () => ({
    useSuperadminCommunicationMessagingCenterMainViewModel: () => mockViewModel(),
  })
);

function buildViewModel(overrides: Record<string, unknown> = {}) {
  return {
    messages: [],
    totalPages: 1,
    totalItems: 0,
    currentPage: 1,
    tenants: [{ id: 'tenant-1', name: 'Iron Forge', plan: 'Pro' }],
    messagesIsPending: false,
    messagesIsError: false,
    isFetchingMessages: false,
    tenantsIsPending: false,
    tenantsIsError: false,
    refetchMessages: vi.fn().mockResolvedValue(undefined),
    refetchTenants: vi.fn().mockResolvedValue(undefined),
    isSending: false,
    sendMessage: vi.fn(),
    search: '',
    setSearch: vi.fn(),
    channelFilter: SUPERADMIN_COMMUNICATION_MESSAGING_ALL_FILTER as SuperadminCommunicationMessagingAllFilter,
    setChannelFilter: vi.fn(),
    setRange: vi.fn(),
    setPage: vi.fn(),
    composeOpen: false,
    openCompose: vi.fn(),
    closeCompose: vi.fn(),
    handleSend: vi.fn(),
    ...overrides,
  };
}

describe('SuperadminCommunicationMessagingCenterMain', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading skeleton while messages are pending', () => {
    mockViewModel.mockReturnValue(buildViewModel({ messagesIsPending: true }));
    render(<SuperadminCommunicationMessagingCenterMain />);
    expect(screen.getByRole('status')).toHaveTextContent('ui.loading_messages_8a71e75');
  });

  it('renders error alert and invokes refetch on retry', () => {
    const refetchMessages = vi.fn().mockResolvedValue(undefined);
    mockViewModel.mockReturnValue(buildViewModel({ messagesIsError: true, refetchMessages }));
    render(<SuperadminCommunicationMessagingCenterMain />);
    expect(screen.getByRole('alert')).toHaveTextContent('ui.messaging_could_not_be_loaded_6e1b20a');
    fireEvent.click(screen.getByRole('button', { name: 'ui.retry_88c6aec' }));
    expect(refetchMessages).toHaveBeenCalledTimes(1);
  });

  it('renders empty state when message list is empty and triggers openCompose', () => {
    const openCompose = vi.fn();
    mockViewModel.mockReturnValue(buildViewModel({ openCompose }));
    render(<SuperadminCommunicationMessagingCenterMain />);
    expect(screen.getByText('ui.no_messages_match_the_current_search_and_filters_041135b')).toBeInTheDocument();
    fireEvent.click(
      screen.getByTestId('superadmin_communication_messaging-superadmin-messaging-main-superadmin_communication_messaging-main-compose')
    );
    expect(openCompose).toHaveBeenCalledTimes(1);
  });

  it('renders messages rows and allows clearing search input', () => {
    const setSearch = vi.fn();
    mockViewModel.mockReturnValue(
      buildViewModel({
        search: 'Iron',
        setSearch,
        totalItems: 1,
        messages: [
          {
            id: 'msg-1',
            tenantId: 'tenant-1',
            tenantName: 'Iron Forge',
            recipient: 'owner@ironforge.io',
            channel: 'WHATSAPP',
            subject: 'Renewal notice',
            status: 'SENT',
            sentAt: '2026-04-01T10:00:00.000Z',
          },
        ],
      })
    );
    render(<SuperadminCommunicationMessagingCenterMain />);
    expect(screen.getByText('Iron Forge')).toBeInTheDocument();
    expect(screen.getByText('Renewal notice')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'ui.clear_search' }));
    expect(setSearch).toHaveBeenCalledWith('');
  });
});
