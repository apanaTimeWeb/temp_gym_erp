// RESPONSIBILITY: End-to-end integration tests for communications_automations using module-local MSW server & Harness (zero cross-module imports).
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { StatusCodes } from 'http-status-codes';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import CommunicationsAutomationsMain from '@/app/frontend_manager/manager_communications/communications_automations/components/ManagerCommunicationsAutomationsMain';
import { MANAGER_COMMUNICATIONS_CAMPAIGNS_API } from '@/app/frontend_manager/manager_communications/communications_automations/config/manager_communications_communications_automations.url_config';
import {
  buildAutomationsMockApiUrl,
  managerCommunicationsHandlers,
  resetManagerCommunicationsAutomationsMockState,
} from '@/app/frontend_manager/manager_communications/communications_automations/mocks/handlers/ManagerCommunicationsAutomationsMockHandlers';
import { ManagerCommunicationsCampaignsHarness } from '@/app/frontend_manager/manager_communications/communications_automations/tests/harness/ManagerCommunicationsAutomationsHarness';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), back: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/frontend_manager/manager_communications/communications_automations',
  useSearchParams: () => new URLSearchParams(),
}));

const automationsServer = setupServer(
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

beforeAll(() => automationsServer.listen({ onUnhandledRequest: 'bypass' }));
afterEach(() => automationsServer.resetHandlers());
afterAll(() => automationsServer.close());

describe('ManagerCommunicationsAutomations behavior', () => {
  beforeEach(() => {
    resetManagerCommunicationsAutomationsMockState();
  });

  it('renders live automations after skeleton loading state in English', async () => {
    render(
      <ManagerCommunicationsCampaignsHarness locale="en">
        <CommunicationsAutomationsMain />
      </ManagerCommunicationsCampaignsHarness>,
    );

    expect(screen.getByRole('status')).toHaveTextContent('Loading Automations...');
    expect(await screen.findByText('Birthday Wishes')).toBeInTheDocument();
    expect(screen.getByText('Gym Anniversary')).toBeInTheDocument();
  });

  it('renders localized Hindi headings and actions cleanly', async () => {
    render(
      <ManagerCommunicationsCampaignsHarness locale="hi">
        <CommunicationsAutomationsMain />
      </ManagerCommunicationsCampaignsHarness>,
    );

    expect(await screen.findByText('स्वचालित ट्रिगर')).toBeInTheDocument();
    expect(screen.getByText('ऑटोमेशन')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'कॉन्फ़िगरेशन संपादित करें' })).toHaveLength(2);
  });

  it('surfaces backend error state and recovers via Retry', async () => {
    let shouldFail = true;
    automationsServer.use(
      http.get(buildAutomationsMockApiUrl(MANAGER_COMMUNICATIONS_CAMPAIGNS_API.AUTOMATIONS), () => {
        if (shouldFail) {
          return HttpResponse.json(
            {
              success: false,
              message: 'Automation service unreachable',
              data: null,
              error: 'INTERNAL_SERVER_ERROR',
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
              errorCode: 'AUTOMATIONS_FETCH_FAILED',
              requestId: crypto.randomUUID(),
            },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return undefined;
      }),
    );

    render(
      <ManagerCommunicationsCampaignsHarness>
        <CommunicationsAutomationsMain />
      </ManagerCommunicationsCampaignsHarness>,
    );

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Automation service unreachable');

    shouldFail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Birthday Wishes')).toBeInTheDocument();
  });

  it('renders empty state when backend returns no automations', async () => {
    automationsServer.use(
      http.get(buildAutomationsMockApiUrl(MANAGER_COMMUNICATIONS_CAMPAIGNS_API.AUTOMATIONS), () =>
        HttpResponse.json({
          success: true,
          message: 'Loaded automations',
          data: [],
          requestId: crypto.randomUUID(),
        }),
      ),
    );

    render(
      <ManagerCommunicationsCampaignsHarness>
        <CommunicationsAutomationsMain />
      </ManagerCommunicationsCampaignsHarness>,
    );

    expect(await screen.findByText('No automations are configured yet.')).toBeInTheDocument();
  });

  it('toggles an automation via PATCH with a valid UUIDv4 Idempotency-Key', async () => {
    let capturedIdempotencyKey: string | null = null;
    automationsServer.use(
      http.patch(buildAutomationsMockApiUrl(`${MANAGER_COMMUNICATIONS_CAMPAIGNS_API.AUTOMATIONS}/:id`), ({ request }) => {
        capturedIdempotencyKey = request.headers.get('Idempotency-Key');
        return undefined;
      }),
    );

    render(
      <ManagerCommunicationsCampaignsHarness>
        <CommunicationsAutomationsMain />
      </ManagerCommunicationsCampaignsHarness>,
    );

    await screen.findByText('Birthday Wishes');
    const toggleSecond = screen.getByTestId('manager_communications-communications-managercommunicationsautomations-button-primary-1');
    expect(toggleSecond).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(toggleSecond);

    await waitFor(() => {
      expect(toggleSecond).toHaveAttribute('aria-pressed', 'true');
    });
    expect(capturedIdempotencyKey).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  });

  it('validates empty template inline, keeps Save clickable, and focuses invalid field', async () => {
    render(
      <ManagerCommunicationsCampaignsHarness>
        <CommunicationsAutomationsMain />
      </ManagerCommunicationsCampaignsHarness>,
    );

    await screen.findByText('Birthday Wishes');
    fireEvent.click(screen.getByTestId('manager_communications-communications-managercommunicationsautomations-button-edit-configuration-0'));

    const templateInput = screen.getByTestId('manager_communications-communications-communicationsautomations-textarea-whatsapp-template-0');
    fireEvent.change(templateInput, { target: { value: '   ' } });
    fireEvent.click(screen.getByTestId('manager_communications-communications-managercommunicationsautomations-button-save-0'));

    expect(await screen.findByText('Message template cannot be empty.')).toBeInTheDocument();
    expect(templateInput).toHaveAttribute('aria-invalid', 'true');
    expect(document.activeElement).toBe(templateInput);
  });

  it('edits and saves template configuration via PATCH and closes editor on success', async () => {
    render(
      <ManagerCommunicationsCampaignsHarness>
        <CommunicationsAutomationsMain />
      </ManagerCommunicationsCampaignsHarness>,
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

  it('renders channel-aware Email badge and Email Template label for email automations', async () => {
    automationsServer.use(
      http.get(buildAutomationsMockApiUrl(MANAGER_COMMUNICATIONS_CAMPAIGNS_API.AUTOMATIONS), () =>
        HttpResponse.json({
          success: true,
          message: 'Automations fetched',
          requestId: crypto.randomUUID(),
          data: [
            {
              id: 'auto-email-1',
              type: 'anniversary',
              title: 'Anniversary Email',
              description: 'Sends an email on member anniversary.',
              enabled: true,
              channel: 'email',
              messageTemplate: 'Happy Anniversary {name}!',
              sendTime: '10:30',
            },
          ],
        }),
      ),
    );

    render(
      <ManagerCommunicationsCampaignsHarness locale="en">
        <CommunicationsAutomationsMain />
      </ManagerCommunicationsCampaignsHarness>,
    );

    expect(await screen.findByText('Anniversary Email')).toBeInTheDocument();
    expect(screen.getByText('Email')).toBeInTheDocument();
    expect(screen.getByText('Email Template')).toBeInTheDocument();
    expect(screen.queryByText('WhatsApp Template')).not.toBeInTheDocument();
  });
});
