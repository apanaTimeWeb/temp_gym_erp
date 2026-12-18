import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import CommunicationsChurnRecoveryMain from '@/app/frontend_manager/manager_communications/communications_churn_recovery/components/ManagerCommunicationsChurnRecoveryMain';
import { MANAGER_COMMUNICATIONS_CAMPAIGNS_API } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/config/manager_communications_communications_churn_recovery.url_config';
import { resetManagerCommunicationsChurnRecoveryMockState } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/mocks/handlers/ManagerCommunicationsChurnRecoveryMockHandlers';
import { MANAGER_HTTP_STATUS } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureHttpStatus';
import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';

vi.mock('next/navigation', () => ({
  useRouter: vi.fn(() => ({ replace: vi.fn(), push: vi.fn(), back: vi.fn(), refresh: vi.fn() })),
  usePathname: vi.fn(() => '/frontend_manager/manager_communications/communications_churn_recovery'),
  useSearchParams: vi.fn(() => new URLSearchParams()),
}));

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('ManagerCommunicationsChurnRecovery behavior', () => {
  beforeEach(() => {
    resetManagerCommunicationsChurnRecoveryMockState();
  });

  it('renders live KPIs and churned members table with masked phone numbers', async () => {
    render(
      <ManagerMocksTestProviders>
        <CommunicationsChurnRecoveryMain />
      </ManagerMocksTestProviders>,
    );

    expect(await screen.findByText('Ravi Shankar')).toBeInTheDocument();
    expect(screen.getByText('98****3222')).toBeInTheDocument();
    expect(screen.queryByText('9876543222')).not.toBeInTheDocument();
    expect(screen.getByText('12.5%')).toBeInTheDocument();
  });

  it('surfaces backend error state and recovers via Retry button', async () => {
    let shouldFail = true;
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_COMMUNICATIONS_CAMPAIGNS_API.CHURNED_MEMBERS), () => {
        if (shouldFail) {
          return HttpResponse.json(
            {
              success: false,
              message: 'Churn service down',
              data: null,
              statusCode: MANAGER_HTTP_STATUS.SERVER_ERROR,
              errorCode: 'CHURN_FETCH_FAILED',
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
        <CommunicationsChurnRecoveryMain />
      </ManagerMocksTestProviders>,
    );

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Churn service down');

    shouldFail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Ravi Shankar')).toBeInTheDocument();
  });

  it('renders localized empty state when backend returns no churned members', async () => {
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_COMMUNICATIONS_CAMPAIGNS_API.CHURNED_MEMBERS), () =>
        HttpResponse.json({
          success: true,
          message: 'Empty churn list',
          data: [],
          requestId: crypto.randomUUID(),
        }),
      ),
    );

    render(
      <ManagerMocksTestProviders>
        <CommunicationsChurnRecoveryMain />
      </ManagerMocksTestProviders>,
    );

    expect(await screen.findByText('No lost members')).toBeInTheDocument();
  });

  it('filters churned members via the search input', async () => {
    render(
      <ManagerMocksTestProviders>
        <CommunicationsChurnRecoveryMain />
      </ManagerMocksTestProviders>,
    );

    await screen.findByText('Ravi Shankar');
    fireEvent.change(screen.getByRole('textbox', { name: 'Search churned members' }), {
      target: { value: 'Anita' },
    });

    await waitFor(() => {
      expect(screen.queryByText('Ravi Shankar')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Anita Desai')).toBeInTheDocument();
  });

  it('keeps composer open on win-back API failure and closes on idempotent POST success', async () => {
    let shouldFailPost = true;
    let capturedKey: string | null = null;

    managerMswServer.use(
      http.post(ManagerInfrastructureMockApiUrl(MANAGER_COMMUNICATIONS_CAMPAIGNS_API.WIN_BACK), ({ request }) => {
        capturedKey = request.headers.get('Idempotency-Key');
        if (shouldFailPost) {
          return HttpResponse.json(
            {
              success: false,
              message: 'Gateway rejected dispatch',
              data: null,
              statusCode: MANAGER_HTTP_STATUS.SERVER_ERROR,
              errorCode: 'WINBACK_FAILED',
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
        <CommunicationsChurnRecoveryMain />
      </ManagerMocksTestProviders>,
    );

    await screen.findByText('Ravi Shankar');
    fireEvent.click(screen.getByRole('button', { name: 'Send win-back message to Ravi Shankar' }));

    expect(await screen.findByRole('dialog', { name: 'Win-Back Message Composer' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Send Win-Back' }));
    await waitFor(() => {
      expect(capturedKey).toBeTruthy();
    });
    expect(screen.getByRole('dialog', { name: 'Win-Back Message Composer' })).toBeInTheDocument();

    shouldFailPost = false;
    fireEvent.click(screen.getByRole('button', { name: 'Send Win-Back' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Win-Back Message Composer' })).not.toBeInTheDocument();
    });
  });
});
