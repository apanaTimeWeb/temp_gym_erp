import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import CommunicationsHistoryMain from '@/app/frontend_manager/manager_communications/communications_history/components/ManagerCommunicationsHistoryMain';
import { MANAGER_COMMUNICATIONS_CAMPAIGNS_API } from '@/app/frontend_manager/manager_communications/communications_history/config/manager_communications_communications_history.url_config';
import { resetManagerCommunicationsHistoryMockState } from '@/app/frontend_manager/manager_communications/communications_history/mocks/handlers/ManagerCommunicationsHistoryMockHandlers';
import { MANAGER_HTTP_STATUS } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureHttpStatus';
import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';

const mockReplace = vi.fn();
let currentQuery = '';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace, push: vi.fn(), back: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/frontend_manager/manager_communications/communications_history',
  useSearchParams: () => new URLSearchParams(currentQuery),
}));

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('ManagerCommunicationsHistory behavior', () => {
  beforeEach(() => {
    resetManagerCommunicationsHistoryMockState();
    currentQuery = '';
    mockReplace.mockReset();
    mockReplace.mockImplementation((url: string) => {
      const idx = url.indexOf('?');
      currentQuery = idx >= 0 ? url.slice(idx + 1) : '';
    });
  });

  it('renders KPI summary and live campaign history table from MSW', async () => {
    render(
      <ManagerMocksTestProviders>
        <CommunicationsHistoryMain />
      </ManagerMocksTestProviders>,
    );

    expect(await screen.findByText('June Renewal Reminder')).toBeInTheDocument();
    expect(screen.getByText('Pending Dues Alert')).toBeInTheDocument();
    expect(screen.getByText('Welcome Back Campaign')).toBeInTheDocument();
    expect(screen.getByText('Monthly Newsletter')).toBeInTheDocument();
    expect(screen.getByText('183')).toBeInTheDocument();
  });

  it('surfaces backend error state and recovers via Retry button', async () => {
    let shouldFail = true;
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_COMMUNICATIONS_CAMPAIGNS_API.CAMPAIGNS), () => {
        if (shouldFail) {
          return HttpResponse.json(
            {
              success: false,
              message: 'History service unavailable',
              data: null,
              statusCode: MANAGER_HTTP_STATUS.SERVER_ERROR,
              errorCode: 'HISTORY_FETCH_FAILED',
              requestId: crypto.randomUUID(),
            },
            { status: MANAGER_HTTP_STATUS.SERVER_ERROR },
          );
        }
        return undefined;
      }),
    );

    render(
      <ManagerMocksTestProviders>
        <CommunicationsHistoryMain />
      </ManagerMocksTestProviders>,
    );

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('History service unavailable');

    shouldFail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('June Renewal Reminder')).toBeInTheDocument();
  });

  it('renders empty state when backend returns zero campaigns', async () => {
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_COMMUNICATIONS_CAMPAIGNS_API.CAMPAIGNS), () =>
        HttpResponse.json({
          success: true,
          message: 'Empty campaigns',
          data: { campaigns: [], total: 0 },
          requestId: crypto.randomUUID(),
        }),
      ),
    );

    render(
      <ManagerMocksTestProviders>
        <CommunicationsHistoryMain />
      </ManagerMocksTestProviders>,
    );

    expect(await screen.findByText('No campaigns yet')).toBeInTheDocument();
  });

  it('filters campaigns by channel via URL search params and MSW query', async () => {
    const view = render(
      <ManagerMocksTestProviders>
        <CommunicationsHistoryMain />
      </ManagerMocksTestProviders>,
    );

    await screen.findByText('Monthly Newsletter');
    fireEvent.click(screen.getByRole('button', { name: 'WhatsApp' }));

    expect(mockReplace).toHaveBeenCalledWith(
      '/frontend_manager/manager_communications/communications_history?channel=whatsapp',
      { scroll: false },
    );

    view.rerender(
      <ManagerMocksTestProviders>
        <CommunicationsHistoryMain />
      </ManagerMocksTestProviders>,
    );

    await waitFor(() => {
      expect(screen.queryByText('Monthly Newsletter')).not.toBeInTheDocument();
    });
    expect(screen.getByText('June Renewal Reminder')).toBeInTheDocument();
    expect(screen.getByText('Pending Dues Alert')).toBeInTheDocument();
  });
});
