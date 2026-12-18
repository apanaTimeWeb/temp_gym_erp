import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import CommunicationsComposeMain from '@/app/frontend_manager/manager_communications/communications_compose/components/ManagerCommunicationsComposeMain';
import { MANAGER_COMMUNICATIONS_CAMPAIGNS_API } from '@/app/frontend_manager/manager_communications/communications_compose/config/manager_communications_communications_compose.url_config';
import { resetManagerCommunicationsComposeMockState } from '@/app/frontend_manager/manager_communications/communications_compose/mocks/handlers/ManagerCommunicationsComposeMockHandlers';
import { useManagerCommunicationsCampaignsStore } from '@/app/frontend_manager/manager_communications/communications_compose/state/useManagerCommunicationsComposeStore';
import { MANAGER_HTTP_STATUS } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureHttpStatus';
import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';

const SEGMENT_ROUTE_PREFIX = MANAGER_COMMUNICATIONS_CAMPAIGNS_API.SEGMENT('placeholder').replace(/\/placeholder$/, '');

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('ManagerCommunicationsCompose behavior', () => {
  beforeEach(() => {
    resetManagerCommunicationsComposeMockState();
    useManagerCommunicationsCampaignsStore.setState({
      selectedSegment: 'expiring_7_days',
      selectedChannel: 'whatsapp',
      isChurnComposerOpen: false,
      selectedChurnedMemberId: null,
    });
  });

  it('loads default segment recipients and updates count when switching segments', async () => {
    render(
      <ManagerMocksTestProviders>
        <CommunicationsComposeMain />
      </ManagerMocksTestProviders>,
    );

    expect(await screen.findAllByText('3 recipients')).not.toHaveLength(0);

    fireEvent.click(screen.getByRole('radio', { name: /All Active Members/ }));
    expect(await screen.findAllByText('5 recipients')).not.toHaveLength(0);
  });

  it('surfaces backend segment fetch error and recovers via Retry button', async () => {
    let shouldFail = true;
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(`${SEGMENT_ROUTE_PREFIX}/:segment`), () => {
        if (shouldFail) {
          return HttpResponse.json(
            {
              success: false,
              message: 'Segments service unavailable',
              data: null,
              statusCode: MANAGER_HTTP_STATUS.SERVER_ERROR,
              errorCode: 'SEGMENT_FETCH_FAILED',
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
        <CommunicationsComposeMain />
      </ManagerMocksTestProviders>,
    );

    expect(await screen.findByText('Segments service unavailable')).toBeInTheDocument();

    shouldFail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findAllByText('3 recipients')).not.toHaveLength(0);
  });

  it('validates title/email subject, retains draft on failure, and resets cleanly after idempotent POST success', async () => {
    let shouldFailPost = true;
    let capturedKey: string | null = null;

    managerMswServer.use(
      http.post(ManagerInfrastructureMockApiUrl(MANAGER_COMMUNICATIONS_CAMPAIGNS_API.CAMPAIGNS), ({ request }) => {
        capturedKey = request.headers.get('Idempotency-Key');
        if (shouldFailPost) {
          return HttpResponse.json(
            {
              success: false,
              message: 'Campaign queue rejected',
              data: null,
              statusCode: MANAGER_HTTP_STATUS.SERVER_ERROR,
              errorCode: 'CAMPAIGN_FAILED',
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
        <CommunicationsComposeMain />
      </ManagerMocksTestProviders>,
    );

    await screen.findAllByText('3 recipients');

    fireEvent.click(screen.getByRole('radio', { name: 'Email' }));
    expect(screen.getByLabelText('Email Subject *')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Send Campaign' }));
    expect(await screen.findByText('Campaign title is required')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Campaign Title *'), { target: { value: 'June Renewal Drive' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send Campaign' }));

    await waitFor(() => {
      expect(capturedKey).toBeTruthy();
    });
    expect(screen.getByLabelText('Campaign Title *')).toHaveValue('June Renewal Drive');

    shouldFailPost = false;
    fireEvent.click(screen.getByRole('button', { name: 'Send Campaign' }));

    await waitFor(() => {
      expect(screen.getByLabelText('Campaign Title *')).toHaveValue('');
    });
  });

  it('opens bulk preview dialog with masked recipient phone numbers', async () => {
    render(
      <ManagerMocksTestProviders>
        <CommunicationsComposeMain />
      </ManagerMocksTestProviders>,
    );

    await screen.findAllByText('3 recipients');
    fireEvent.click(screen.getByRole('button', { name: 'Preview & Send' }));

    expect(await screen.findByRole('dialog', { name: 'Bulk message dialog' })).toBeInTheDocument();
    expect(screen.getByText('98****3215')).toBeInTheDocument();
    expect(screen.queryByText('9876543215')).not.toBeInTheDocument();
  });
});
