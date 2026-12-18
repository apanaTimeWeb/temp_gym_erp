import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import CommunicationsAutomationsMain from '@/app/frontend_manager/manager_communications/communications_automations/components/ManagerCommunicationsAutomationsMain';
import { MANAGER_COMMUNICATIONS_CAMPAIGNS_API } from '@/app/frontend_manager/manager_communications/communications_automations/config/manager_communications_communications_automations.url_config';
import { resetManagerCommunicationsAutomationsMockState } from '@/app/frontend_manager/manager_communications/communications_automations/mocks/handlers/ManagerCommunicationsAutomationsMockHandlers';
import { MANAGER_HTTP_STATUS } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureHttpStatus';
import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('ManagerCommunicationsAutomations behavior', () => {
  beforeEach(() => {
    resetManagerCommunicationsAutomationsMockState();
  });

  it('renders live automations after loading state', async () => {
    render(
      <ManagerMocksTestProviders>
        <CommunicationsAutomationsMain />
      </ManagerMocksTestProviders>,
    );

    expect(screen.getByRole('status')).toHaveTextContent('Loading Automations...');
    expect(await screen.findByText('Birthday Wishes')).toBeInTheDocument();
    expect(screen.getByText('Gym Anniversary')).toBeInTheDocument();
  });

  it('surfaces backend error state and recovers via Retry', async () => {
    let shouldFail = true;
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_COMMUNICATIONS_CAMPAIGNS_API.AUTOMATIONS), () => {
        if (shouldFail) {
          return HttpResponse.json(
            {
              success: false,
              message: 'Automation service unreachable',
              data: null,
              statusCode: MANAGER_HTTP_STATUS.SERVER_ERROR,
              errorCode: 'AUTOMATIONS_FETCH_FAILED',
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
        <CommunicationsAutomationsMain />
      </ManagerMocksTestProviders>,
    );

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Automation service unreachable');

    shouldFail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Birthday Wishes')).toBeInTheDocument();
  });

  it('renders empty state when backend returns no automations', async () => {
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_COMMUNICATIONS_CAMPAIGNS_API.AUTOMATIONS), () =>
        HttpResponse.json(
          {
            success: true,
            message: 'Loaded automations',
            data: [],
            requestId: crypto.randomUUID(),
          },
        ),
      ),
    );

    render(
      <ManagerMocksTestProviders>
        <CommunicationsAutomationsMain />
      </ManagerMocksTestProviders>,
    );

    expect(await screen.findByText('No automations are configured yet.')).toBeInTheDocument();
  });

  it('toggles an automation via PATCH with Idempotency-Key and updates state', async () => {
    let capturedIdempotencyKey: string | null = null;
    managerMswServer.use(
      http.patch(ManagerInfrastructureMockApiUrl(`${MANAGER_COMMUNICATIONS_CAMPAIGNS_API.AUTOMATIONS}/:id`), ({ request }) => {
        capturedIdempotencyKey = request.headers.get('Idempotency-Key');
        return undefined;
      }),
    );

    render(
      <ManagerMocksTestProviders>
        <CommunicationsAutomationsMain />
      </ManagerMocksTestProviders>,
    );

    await screen.findByText('Birthday Wishes');
    const toggleSecond = screen.getByTestId('manager_communications-communications-managercommunicationsautomations-button-primary-1');
    expect(toggleSecond).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(toggleSecond);

    await waitFor(() => {
      expect(toggleSecond).toHaveAttribute('aria-pressed', 'true');
    });
    expect(capturedIdempotencyKey).toBeTruthy();
  });

  it('edits and saves template configuration via PATCH and closes editor on success', async () => {
    render(
      <ManagerMocksTestProviders>
        <CommunicationsAutomationsMain />
      </ManagerMocksTestProviders>,
    );

    await screen.findByText('Birthday Wishes');
    fireEvent.click(screen.getByTestId('manager_communications-communications-managercommunicationsautomations-button-edit-configuration-0'));

    const sendTimeInput = screen.getByTestId('manager_communications-communications-managercommunicationsautomations-input-send-time-0');
    const templateInput = screen.getByTestId('manager_communications-communications-communicationsautomations-textarea-whatsapp-template-0');

    fireEvent.change(sendTimeInput, { target: { value: '08:30' } });
    fireEvent.change(templateInput, { target: { value: 'Happy Birthday {name}!' } });
    fireEvent.click(screen.getByTestId('manager_communications-communications-managercommunicationsautomations-button-save-0'));

    await waitFor(() => {
      expect(screen.queryByTestId('manager_communications-communications-managercommunicationsautomations-button-save-0')).not.toBeInTheDocument();
    });
    expect(screen.getByText(/Happy Birthday \{name\}!/)).toBeInTheDocument();
  });
});
