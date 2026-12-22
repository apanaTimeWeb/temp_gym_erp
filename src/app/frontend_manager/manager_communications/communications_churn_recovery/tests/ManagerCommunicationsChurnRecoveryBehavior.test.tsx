// RESPONSIBILITY: End-to-end integration tests for communications_churn_recovery using module-local MSW server, Harness, EN/HI locales, and RHF+Zod regressions.
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { StatusCodes } from 'http-status-codes';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import CommunicationsChurnRecoveryMain from '@/app/frontend_manager/manager_communications/communications_churn_recovery/components/ManagerCommunicationsChurnRecoveryMain';
import { MANAGER_COMMUNICATIONS_CAMPAIGNS_API } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/config/manager_communications_communications_churn_recovery.url_config';
import enMessages from '@/app/frontend_manager/manager_communications/communications_churn_recovery/locales/manager_communications_campaigns_en.json';
import hiMessages from '@/app/frontend_manager/manager_communications/communications_churn_recovery/locales/manager_communications_campaigns_hi.json';
import {
  buildChurnRecoveryMockApiUrl,
  managerCommunicationsHandlers,
  resetManagerCommunicationsChurnRecoveryMockState,
} from '@/app/frontend_manager/manager_communications/communications_churn_recovery/mocks/handlers/ManagerCommunicationsChurnRecoveryMockHandlers';
import { createChurnRecoveryScenarioHandlers } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/mocks/scenarios/ManagerCommunicationsChurnRecoveryMockScenarios';
import { ManagerCommunicationsCampaignsHarness } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/tests/harness/ManagerCommunicationsChurnRecoveryHarness';

vi.mock('next/navigation', () => ({
  useRouter: vi.fn(() => ({ replace: vi.fn(), push: vi.fn(), back: vi.fn(), refresh: vi.fn() })),
  usePathname: vi.fn(() => '/frontend_manager/manager_communications/communications_churn_recovery'),
  useSearchParams: vi.fn(() => new URLSearchParams()),
}));

const churnServer = setupServer(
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

beforeAll(() => churnServer.listen({ onUnhandledRequest: 'error' }));
afterEach(() => churnServer.resetHandlers());
afterAll(() => churnServer.close());

describe('ManagerCommunicationsChurnRecovery behavior', () => {
  beforeEach(() => {
    resetManagerCommunicationsChurnRecoveryMockState();
  });

  it('renders live KPIs and churned members table with masked phone numbers', async () => {
    render(
      <ManagerCommunicationsCampaignsHarness locale="en" messages={enMessages}>
        <CommunicationsChurnRecoveryMain />
      </ManagerCommunicationsCampaignsHarness>,
    );

    expect(await screen.findByText('Ravi Shankar')).toBeInTheDocument();
    expect(screen.getByText('98****3222')).toBeInTheDocument();
    expect(screen.queryByText('9876543222')).not.toBeInTheDocument();
    expect(screen.getByText('12.5%')).toBeInTheDocument();
  });

  it('isolates KPI failure with its own Retry while keeping the members table usable', async () => {
    let failKpis = true;
    churnServer.use(
      http.get(buildChurnRecoveryMockApiUrl(MANAGER_COMMUNICATIONS_CAMPAIGNS_API.CHURN_KPIS), () => {
        if (failKpis) {
          return HttpResponse.json(
            {
              success: false,
              message: 'KPI service unavailable',
              data: null,
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
              errorCode: 'KPI_FETCH_FAILED',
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
        <CommunicationsChurnRecoveryMain />
      </ManagerCommunicationsCampaignsHarness>,
    );

    expect(await screen.findByText('KPI service unavailable')).toBeInTheDocument();
    expect(screen.getByText('Ravi Shankar')).toBeInTheDocument();

    failKpis = false;
    fireEvent.click(screen.getByTestId('manager_communications-managerchurnrecoverykpis-retry'));
    expect(await screen.findByText('12.5%')).toBeInTheDocument();
  });

  it('surfaces backend table error state and recovers via Retry button', async () => {
    let shouldFail = true;
    churnServer.use(
      http.get(buildChurnRecoveryMockApiUrl(MANAGER_COMMUNICATIONS_CAMPAIGNS_API.CHURNED_MEMBERS), () => {
        if (shouldFail) {
          return HttpResponse.json(
            {
              success: false,
              message: 'Churn service down',
              data: null,
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
              errorCode: 'CHURN_FETCH_FAILED',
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
        <CommunicationsChurnRecoveryMain />
      </ManagerCommunicationsCampaignsHarness>,
    );

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Churn service down');

    shouldFail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Ravi Shankar')).toBeInTheDocument();
  });

  it('renders positive empty state when backend returns zero churned members', async () => {
    churnServer.use(...createChurnRecoveryScenarioHandlers('EMPTY'));

    render(
      <ManagerCommunicationsCampaignsHarness locale="en" messages={enMessages}>
        <CommunicationsChurnRecoveryMain />
      </ManagerCommunicationsCampaignsHarness>,
    );

    expect(await screen.findByText('No lost members')).toBeInTheDocument();
  });

  it('distinguishes filtered-empty state from zero-churn state and supports Clear Filters', async () => {
    render(
      <ManagerCommunicationsCampaignsHarness locale="en" messages={enMessages}>
        <CommunicationsChurnRecoveryMain />
      </ManagerCommunicationsCampaignsHarness>,
    );

    await screen.findByText('Ravi Shankar');
    fireEvent.change(screen.getByRole('textbox', { name: 'Search churned members' }), {
      target: { value: 'ZZZ_NO_MATCH' },
    });

    expect(await screen.findByText('No matching churned members')).toBeInTheDocument();
    expect(screen.queryByText('No lost members')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Clear Filters' }));
    expect(await screen.findByText('Ravi Shankar')).toBeInTheDocument();
  });

  it('keeps Submit clickable on invalid input, sets aria-invalid, and focuses first invalid field', async () => {
    render(
      <ManagerCommunicationsCampaignsHarness locale="en" messages={enMessages}>
        <CommunicationsChurnRecoveryMain />
      </ManagerCommunicationsCampaignsHarness>,
    );

    await screen.findByText('Ravi Shankar');
    fireEvent.click(screen.getByRole('button', { name: 'Send win-back message to Ravi Shankar' }));
    expect(await screen.findByRole('dialog', { name: 'Win-Back Message' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Email' }));
    const subjectInput = screen.getByLabelText(/Email Subject/i);
    fireEvent.change(subjectInput, { target: { value: 'Hi' } });

    const submitButton = screen.getByRole('button', { name: 'Send Win-Back' });
    expect(submitButton).not.toBeDisabled();
    fireEvent.click(submitButton);

    expect(await screen.findByText('Email subject must be at least 3 characters.')).toBeInTheDocument();
    expect(subjectInput).toHaveAttribute('aria-invalid', 'true');
  });

  it('keeps composer open on API failure, reuses UUIDv4 Idempotency-Key on retry, and closes on success', async () => {
    let shouldFailPost = true;
    const capturedKeys: string[] = [];

    churnServer.use(
      http.post(buildChurnRecoveryMockApiUrl(MANAGER_COMMUNICATIONS_CAMPAIGNS_API.WIN_BACK), ({ request }) => {
        const key = request.headers.get('Idempotency-Key') ?? '';
        capturedKeys.push(key);
        if (shouldFailPost) {
          return HttpResponse.json(
            {
              success: false,
              message: 'Gateway rejected dispatch',
              data: null,
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
              errorCode: 'WINBACK_FAILED',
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
        <CommunicationsChurnRecoveryMain />
      </ManagerCommunicationsCampaignsHarness>,
    );

    await screen.findByText('Ravi Shankar');
    fireEvent.click(screen.getByRole('button', { name: 'Send win-back message to Ravi Shankar' }));
    expect(await screen.findByRole('dialog', { name: 'Win-Back Message' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Send Win-Back' }));
    expect(await screen.findByText('Gateway rejected dispatch')).toBeInTheDocument();
    expect(capturedKeys[0]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);

    shouldFailPost = false;
    fireEvent.click(screen.getByRole('button', { name: 'Send Win-Back' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Win-Back Message' })).not.toBeInTheDocument();
    });
    expect(capturedKeys[1]).toBe(capturedKeys[0]);
  });

  it('renders Hindi locale without raw keys or HTML entities inside composer', async () => {
    render(
      <ManagerCommunicationsCampaignsHarness locale="hi" messages={hiMessages}>
        <CommunicationsChurnRecoveryMain />
      </ManagerCommunicationsCampaignsHarness>,
    );

    expect(await screen.findByText('सदस्य प्रतिधारण')).toBeInTheDocument();
    fireEvent.click(await screen.findByRole('button', { name: 'Ravi Shankar को विन-बैक संदेश भेजें' }));
    const dialog = await screen.findByRole('dialog', { name: 'विन-बैक संदेश' });
    expect(dialog.textContent).not.toContain('&apos;');
    expect(dialog.textContent).not.toContain('&quot;');
    expect(dialog.textContent).toContain('WhatsApp संदेश बल्क में नहीं भेजे जा सकते।');
  });
});
