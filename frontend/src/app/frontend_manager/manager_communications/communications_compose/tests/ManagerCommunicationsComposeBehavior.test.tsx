// RESPONSIBILITY: End-to-end integration tests for communications_compose with module-local MSW, EN/HI locales, RHF+Zod validation, and idempotency reuse.
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { StatusCodes } from 'http-status-codes';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import CommunicationsComposeMain from '@/app/frontend_manager/manager_communications/communications_compose/components/ManagerCommunicationsComposeMain';
import { MANAGER_COMMUNICATIONS_CAMPAIGNS_API } from '@/app/frontend_manager/manager_communications/communications_compose/config/manager_communications_communications_compose.url_config';
import enMessages from '@/app/frontend_manager/manager_communications/communications_compose/locales/manager_communications_campaigns_en.json';
import hiMessages from '@/app/frontend_manager/manager_communications/communications_compose/locales/manager_communications_campaigns_hi.json';
import {
  buildComposeMockApiUrl,
  managerCommunicationsHandlers,
  resetManagerCommunicationsComposeMockState,
} from '@/app/frontend_manager/manager_communications/communications_compose/mocks/handlers/ManagerCommunicationsComposeMockHandlers';
import { createComposeScenarioHandlers } from '@/app/frontend_manager/manager_communications/communications_compose/mocks/scenarios/ManagerCommunicationsComposeMockScenarios';
import { useManagerCommunicationsCampaignsStore } from '@/app/frontend_manager/manager_communications/communications_compose/state/useManagerCommunicationsComposeStore';
import { ManagerCommunicationsCampaignsHarness } from '@/app/frontend_manager/manager_communications/communications_compose/tests/harness/ManagerCommunicationsComposeHarness';

const composeServer = setupServer(
  http.get('/frontend_auth/auth/token', () =>
    HttpResponse.json({
      success: true,
      message: 'Session active',
      requestId: '00000000-0000-4000-8000-000000000099',
      data: {
        authenticated: true,
        user: { id: 'mgr-1', name: 'Manager One', email: 'mgr@example.com', role: 'MANAGER', tenantId: 'tenant-1' },
      },
    }),
  ),
  ...managerCommunicationsHandlers,
);

beforeAll(() => composeServer.listen({ onUnhandledRequest: 'error' }));
afterEach(() => composeServer.resetHandlers());
afterAll(() => composeServer.close());

describe('ManagerCommunicationsCompose behavior', () => {
  beforeEach(() => {
    resetManagerCommunicationsComposeMockState();
    useManagerCommunicationsCampaignsStore.getState().resetComposeUi();
  });

  it('loads default segment recipients and updates count when switching segments', async () => {
    render(
      <ManagerCommunicationsCampaignsHarness locale="en" messages={enMessages}>
        <CommunicationsComposeMain />
      </ManagerCommunicationsCampaignsHarness>,
    );

    expect(await screen.findAllByText('3 recipients')).not.toHaveLength(0);

    fireEvent.click(screen.getByRole('radio', { name: /All Active Members/ }));
    expect(await screen.findAllByText('5 recipients')).not.toHaveLength(0);
  });

  it('surfaces backend segment fetch error and recovers via Retry button', async () => {
    let shouldFail = true;
    composeServer.use(
      ...createComposeScenarioHandlers('SERVER_500'),
    );

    render(
      <ManagerCommunicationsCampaignsHarness locale="en" messages={enMessages}>
        <CommunicationsComposeMain />
      </ManagerCommunicationsCampaignsHarness>,
    );

    expect(await screen.findByText('Internal server error')).toBeInTheDocument();

    shouldFail = false;
    composeServer.resetHandlers();
    if (!shouldFail) {
      fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    }
    expect(await screen.findAllByText('3 recipients')).not.toHaveLength(0);
  });

  it('validates title/email subject, sets aria-invalid, retains draft on failure, reuses UUIDv4 Idempotency-Key, and resets on success', async () => {
    let shouldFailPost = true;
    const capturedKeys: string[] = [];

    composeServer.use(
      http.post(buildComposeMockApiUrl(MANAGER_COMMUNICATIONS_CAMPAIGNS_API.CAMPAIGNS), ({ request }) => {
        capturedKeys.push(request.headers.get('Idempotency-Key') ?? '');
        if (shouldFailPost) {
          return HttpResponse.json(
            {
              success: false,
              message: 'Campaign queue rejected',
              data: null,
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
              errorCode: 'CAMPAIGN_FAILED',
              requestId: crypto.randomUUID(),
            },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return undefined;
      }),
    );

    render(
      <ManagerCommunicationsCampaignsHarness locale="en" messages={enMessages}>
        <CommunicationsComposeMain />
      </ManagerCommunicationsCampaignsHarness>,
    );

    await screen.findAllByText('3 recipients');

    fireEvent.click(screen.getByRole('radio', { name: 'Email' }));
    expect(screen.getByLabelText('Email Subject *')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Send Campaign' }));
    expect(await screen.findByText('Campaign title is required')).toBeInTheDocument();
    const titleInput = screen.getByLabelText('Campaign Title *');
    expect(titleInput).toHaveAttribute('aria-invalid', 'true');

    fireEvent.change(titleInput, { target: { value: 'June Renewal Drive' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send Campaign' }));

    await waitFor(() => {
      expect(capturedKeys.length).toBe(1);
    });
    expect(capturedKeys[0]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    expect(titleInput).toHaveValue('June Renewal Drive');

    shouldFailPost = false;
    fireEvent.click(screen.getByRole('button', { name: 'Send Campaign' }));

    await waitFor(() => {
      expect(titleInput).toHaveValue('');
    });
    expect(capturedKeys[1]).toBe(capturedKeys[0]);
  });

  it('opens bulk preview dialog with masked recipient phone numbers', async () => {
    render(
      <ManagerCommunicationsCampaignsHarness locale="en" messages={enMessages}>
        <CommunicationsComposeMain />
      </ManagerCommunicationsCampaignsHarness>,
    );

    await screen.findAllByText('3 recipients');
    fireEvent.click(screen.getByRole('button', { name: 'Preview & Send' }));

    expect(await screen.findByRole('dialog', { name: 'Bulk message dialog' })).toBeInTheDocument();
    expect(screen.getByText('98****3215')).toBeInTheDocument();
    expect(screen.queryByText('9876543215')).not.toBeInTheDocument();
  });

  it('renders Hindi locale cleanly for segment cards, validation, and bulk preview dialog', async () => {
    render(
      <ManagerCommunicationsCampaignsHarness locale="hi" messages={hiMessages}>
        <CommunicationsComposeMain />
      </ManagerCommunicationsCampaignsHarness>,
    );

    expect(await screen.findByText('संदेश लिखें')).toBeInTheDocument();
    expect(await screen.findByRole('radio', { name: /सभी सक्रिय सदस्य/ })).toBeInTheDocument();
    expect(await screen.findAllByText('3 प्राप्तकर्ता')).not.toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'अभियान भेजें' }));
    expect(await screen.findByText('अभियान शीर्षक आवश्यक है')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'पूर्वावलोकन और भेजें' }));
    const dialog = await screen.findByRole('dialog', { name: 'बल्क संदेश संवाद' });
    expect(dialog.textContent).not.toContain('&quot;');
    expect(dialog.textContent).not.toContain('&apos;');
  });
});
