// RESPONSIBILITY: End-to-end integration tests for communications_history using module-local MSW, EN/HI locales, KPI error isolation, and Clear Filters recovery.
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { StatusCodes } from 'http-status-codes';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import CommunicationsHistoryMain from '@/app/frontend_manager/manager_communications/communications_history/components/ManagerCommunicationsHistoryMain';
import { MANAGER_COMMUNICATIONS_CAMPAIGNS_API } from '@/app/frontend_manager/manager_communications/communications_history/config/manager_communications_communications_history.url_config';
import enMessages from '@/app/frontend_manager/manager_communications/communications_history/locales/manager_communications_campaigns_en.json';
import hiMessages from '@/app/frontend_manager/manager_communications/communications_history/locales/manager_communications_campaigns_hi.json';
import {
  buildHistoryMockApiUrl,
  managerCommunicationsHandlers,
  resetManagerCommunicationsHistoryMockState,
} from '@/app/frontend_manager/manager_communications/communications_history/mocks/handlers/ManagerCommunicationsHistoryMockHandlers';
import { ManagerCommunicationsCampaignsHarness } from '@/app/frontend_manager/manager_communications/communications_history/tests/harness/ManagerCommunicationsHistoryHarness';

const mockReplace = vi.fn();
let currentQuery = '';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace, push: vi.fn(), back: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/frontend_manager/manager_communications/communications_history',
  useSearchParams: () => new URLSearchParams(currentQuery),
}));

const historyServer = setupServer(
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

beforeAll(() => historyServer.listen({ onUnhandledRequest: 'error' }));
afterEach(() => historyServer.resetHandlers());
afterAll(() => historyServer.close());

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
      <ManagerCommunicationsCampaignsHarness locale="en" messages={enMessages}>
        <CommunicationsHistoryMain />
      </ManagerCommunicationsCampaignsHarness>,
    );

    expect(await screen.findByText('June Renewal Reminder')).toBeInTheDocument();
    expect(screen.getByText('Pending Dues Alert')).toBeInTheDocument();
    expect(screen.getByText('Welcome Back Campaign')).toBeInTheDocument();
    expect(screen.getByText('Monthly Newsletter')).toBeInTheDocument();
    expect(await screen.findByText('183')).toBeInTheDocument();
  });

  it('isolates KPI failure with its own Retry while keeping history table usable', async () => {
    let failKpis = true;
    historyServer.use(
      http.get(buildHistoryMockApiUrl(MANAGER_COMMUNICATIONS_CAMPAIGNS_API.KPIS), () => {
        if (failKpis) {
          return HttpResponse.json(
            {
              success: false,
              message: 'KPI service down',
              data: null,
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
              errorCode: 'KPI_FAILED',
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
        <CommunicationsHistoryMain />
      </ManagerCommunicationsCampaignsHarness>,
    );

    expect(await screen.findByText('KPI service down')).toBeInTheDocument();
    expect(await screen.findByText('June Renewal Reminder')).toBeInTheDocument();

    failKpis = false;
    fireEvent.click(screen.getByTestId('manager_communications-managercommunicationshistory-kpis-retry'));
    expect(await screen.findByText('183')).toBeInTheDocument();
  });

  it('surfaces backend error state and recovers via Retry button', async () => {
    let shouldFail = true;
    historyServer.use(
      http.get(buildHistoryMockApiUrl(MANAGER_COMMUNICATIONS_CAMPAIGNS_API.CAMPAIGNS), () => {
        if (shouldFail) {
          return HttpResponse.json(
            {
              success: false,
              message: 'History service unavailable',
              data: null,
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
              errorCode: 'HISTORY_FETCH_FAILED',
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
        <CommunicationsHistoryMain />
      </ManagerCommunicationsCampaignsHarness>,
    );

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('History service unavailable');

    shouldFail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('June Renewal Reminder')).toBeInTheDocument();
  });

  it('renders empty state when backend returns zero campaigns', async () => {
    historyServer.use(
      http.get(buildHistoryMockApiUrl(MANAGER_COMMUNICATIONS_CAMPAIGNS_API.CAMPAIGNS), () =>
        HttpResponse.json({
          success: true,
          message: 'Empty campaigns',
          data: { campaigns: [], total: 0 },
          requestId: crypto.randomUUID(),
        }),
      ),
    );

    render(
      <ManagerCommunicationsCampaignsHarness locale="en" messages={enMessages}>
        <CommunicationsHistoryMain />
      </ManagerCommunicationsCampaignsHarness>,
    );

    expect(await screen.findByText('No campaigns yet')).toBeInTheDocument();
  });

  it('supports filtered-empty state with Clear Filters recovery', async () => {
    currentQuery = 'search=NO_SUCH_CAMPAIGN';
    const view = render(
      <ManagerCommunicationsCampaignsHarness locale="en" messages={enMessages}>
        <CommunicationsHistoryMain />
      </ManagerCommunicationsCampaignsHarness>,
    );

    expect(await screen.findByText('No campaigns match these filters')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('manager-communications-history-clear-filters'));

    view.rerender(
      <ManagerCommunicationsCampaignsHarness locale="en" messages={enMessages}>
        <CommunicationsHistoryMain />
      </ManagerCommunicationsCampaignsHarness>,
    );

    expect(await screen.findByText('June Renewal Reminder')).toBeInTheDocument();
  });

  it('filters campaigns by channel via URL search params and MSW query', async () => {
    const view = render(
      <ManagerCommunicationsCampaignsHarness locale="en" messages={enMessages}>
        <CommunicationsHistoryMain />
      </ManagerCommunicationsCampaignsHarness>,
    );

    await screen.findByText('Monthly Newsletter');
    fireEvent.click(screen.getByRole('button', { name: 'WhatsApp' }));

    expect(mockReplace).toHaveBeenCalledWith(
      '/frontend_manager/manager_communications/communications_history?channel=whatsapp',
      { scroll: false },
    );

    view.rerender(
      <ManagerCommunicationsCampaignsHarness locale="en" messages={enMessages}>
        <CommunicationsHistoryMain />
      </ManagerCommunicationsCampaignsHarness>,
    );

    await waitFor(() => {
      expect(screen.queryByText('Monthly Newsletter')).not.toBeInTheDocument();
    });
    expect(screen.getByText('June Renewal Reminder')).toBeInTheDocument();
    expect(screen.getByText('Pending Dues Alert')).toBeInTheDocument();
  });

  it('renders Hindi locale cleanly for KPIs, headers, and status badges', async () => {
    render(
      <ManagerCommunicationsCampaignsHarness locale="hi" messages={hiMessages}>
        <CommunicationsHistoryMain />
      </ManagerCommunicationsCampaignsHarness>,
    );

    expect(await screen.findByText('संचार इतिहास')).toBeInTheDocument();
    expect(await screen.findByText('कुल भेजे गए संदेश')).toBeInTheDocument();
    expect(await screen.findByText('June Renewal Reminder')).toBeInTheDocument();
  });

  it('renders scheduled campaigns with localized Scheduled label and info styling instead of green Sent fallback', async () => {
    historyServer.use(
      http.get(buildHistoryMockApiUrl(MANAGER_COMMUNICATIONS_CAMPAIGNS_API.CAMPAIGNS), () =>
        HttpResponse.json({
          success: true,
          message: 'Campaigns fetched',
          data: {
            campaigns: [
              {
                id: 'c-sched-1',
                title: 'Queued Diwali Blast',
                channel: 'whatsapp',
                segment: 'all_active',
                segmentLabel: 'All Active Members',
                message: 'Happy Diwali!',
                recipientCount: 15,
                sentCount: 0,
                failedCount: 0,
                deliveredCount: 0,
                status: 'scheduled',
                sentAt: '2026-12-26T08:00:00.000Z',
                sentBy: 'Manager',
              },
            ],
            total: 1,
          },
          requestId: crypto.randomUUID(),
        }),
      ),
    );

    render(
      <ManagerCommunicationsCampaignsHarness locale="en" messages={enMessages}>
        <CommunicationsHistoryMain />
      </ManagerCommunicationsCampaignsHarness>,
    );

    const badge = await screen.findByTestId('manager_communications-manager-communications-history-status-c-sched-1');
    expect(badge).toHaveTextContent('Scheduled');
    expect(badge.className).toContain('bg-info-bg');
    expect(badge.className).toContain('text-info-text');
    expect(badge.className).not.toContain('bg-success-bg');
  });
});
