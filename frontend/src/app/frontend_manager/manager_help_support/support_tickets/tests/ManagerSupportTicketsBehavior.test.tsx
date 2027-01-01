// RESPONSIBILITY: Verifies Manager Support Tickets user-visible flows against a module-local MSW server and isolated harness.
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';

import ManagerSupportTicketsKPIs from '@/app/frontend_manager/manager_help_support/support_tickets/components/ManagerSupportTicketsKPIs';
import ManagerSupportTicketsMain from '@/app/frontend_manager/manager_help_support/support_tickets/components/ManagerSupportTicketsMain';
import ManagerSupportTicketsTable from '@/app/frontend_manager/manager_help_support/support_tickets/components/ManagerSupportTicketsTable';
import { MANAGER_SUPPORT_TICKETS_API } from '@/app/frontend_manager/manager_help_support/support_tickets/config/manager_support_tickets.url_config';
import managerSupportTicketsMessagesHi from '@/app/frontend_manager/manager_help_support/support_tickets/locales/manager_support_tickets_hi.json';
import { MOCK_SUPPORT_KPIS, MOCK_SUPPORT_TICKETS } from '@/app/frontend_manager/manager_help_support/support_tickets/mocks/fixtures/ManagerSupportTicketsMockData';
import {
  managerSupportTicketsHandlers,
  resetManagerSupportTicketsMockState,
} from '@/app/frontend_manager/manager_help_support/support_tickets/mocks/handlers/ManagerSupportTicketsMockHandlers';
import { useManagerSupportTicketsUiStore } from '@/app/frontend_manager/manager_help_support/support_tickets/state/useManagerSupportTicketsUiStore';
import { ManagerSupportTicketsHarness } from '@/app/frontend_manager/manager_help_support/support_tickets/tests/harness/ManagerSupportTicketsHarness';

const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const sessionHandler = http.get('*/frontend_auth/auth/token', () =>
  HttpResponse.json({
    success: true,
    requestId: '11111111-1111-4111-8111-111111111111',
    message: 'Authenticated',
    data: {
      authenticated: true,
      user: {
        id: 'mgr-support-1',
        name: 'Test Manager',
        email: 'manager@example.com',
        role: 'MANAGER',
        tenantId: 'tenant-support-1',
      },
    },
  }),
);

const supportServer = setupServer(sessionHandler, ...managerSupportTicketsHandlers);

beforeAll(() => supportServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  resetManagerSupportTicketsMockState();
  useManagerSupportTicketsUiStore.setState({
    statusFilter: 'ALL',
    categoryFilter: 'ALL',
    search: '',
    isCreateModalOpen: false,
    selectedTicketId: null,
  });
});
afterEach(() => supportServer.resetHandlers());
afterAll(() => supportServer.close());

describe('ManagerSupportTicketsBehavior', () => {
  it('renders ticket table rows and triggers selection on click', async () => {
    const user = userEvent.setup();
    let selected: typeof MOCK_SUPPORT_TICKETS[0] | null = null;
    render(
      <ManagerSupportTicketsHarness>
        <ManagerSupportTicketsTable
          tickets={MOCK_SUPPORT_TICKETS}
          onSelectTicket={(t) => {
            selected = t;
          }}
        />
      </ManagerSupportTicketsHarness>,
    );

    expect(screen.getByText('TICK-8021')).toBeInTheDocument();
    expect(screen.getByText('Additional Biometric Fingerprint Scanner Request for Studio 2')).toBeInTheDocument();

    const row = screen.getByTestId(`manager_support-ticket-row-${MOCK_SUPPORT_TICKETS[0]!.id}`);
    await user.click(row);
    expect(selected).toEqual(MOCK_SUPPORT_TICKETS[0]);
  });

  it('renders KPI values correctly', () => {
    render(
      <ManagerSupportTicketsHarness>
        <ManagerSupportTicketsKPIs kpis={MOCK_SUPPORT_KPIS} />
      </ManagerSupportTicketsHarness>,
    );
    expect(screen.getByText('Total Tickets')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('raises a support ticket with UUIDv4 Idempotency-Key and opens thread drawer to send reply', async () => {
    const user = userEvent.setup();
    let capturedCreateKey: string | null = null;
    let capturedReplyKey: string | null = null;

    supportServer.use(
      http.post(ManagerInfrastructureMockApiUrl(MANAGER_SUPPORT_TICKETS_API.TICKETS), async ({ request }) => {
        capturedCreateKey = request.headers.get('Idempotency-Key');
        const body = await request.json() as { subject: string; category: string; priority: string; description: string };
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Support ticket raised',
          data: {
            id: 't-new-1',
            ticketNumber: 'TICK-9901',
            subject: body.subject,
            category: body.category,
            priority: body.priority,
            status: 'OPEN',
            createdAt: '2026-11-11T10:00:00.000Z',
            updatedAt: '2026-11-11T10:00:00.000Z',
            description: body.description,
            messages: [{ id: 'm-new', senderRole: 'MANAGER', senderName: 'Gym Manager', message: body.description, sentAt: '2026-11-11T10:00:00.000Z' }],
          },
        });
      }),
      http.post(ManagerInfrastructureMockApiUrl(`${MANAGER_SUPPORT_TICKETS_API.TICKETS}/:ticketId/reply`), async ({ request }) => {
        capturedReplyKey = request.headers.get('Idempotency-Key');
        const body = await request.json() as { message: string };
        const base = MOCK_SUPPORT_TICKETS[0]!;
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Reply sent',
          data: {
            ...base,
            messages: [
              ...base.messages,
              { id: 'm-reply-1', senderRole: 'MANAGER', senderName: 'Gym Manager', message: body.message, sentAt: '2026-11-11T10:05:00.000Z' },
            ],
          },
        });
      }),
    );

    render(<ManagerSupportTicketsHarness><ManagerSupportTicketsMain /></ManagerSupportTicketsHarness>);
    await waitFor(() => expect(screen.getByText('TICK-8021')).toBeInTheDocument());

    await user.click(screen.getByTestId('manager_support-button-raise-ticket'));
    await user.type(screen.getByTestId('manager_support-input-subject'), 'AC unit noise in cardio zone');
    await user.type(screen.getByTestId('manager_support-input-description'), 'Cardio zone HVAC unit has been vibrating loudly since morning.');
    await user.click(screen.getByTestId('manager_support-button-submit-ticket'));

    await waitFor(() => expect(capturedCreateKey).toMatch(UUID_V4_RE));

    await user.click(screen.getByTestId(`manager_support-ticket-row-${MOCK_SUPPORT_TICKETS[0]!.id}`));
    expect(await screen.findByTestId('manager_support-thread-drawer')).toBeInTheDocument();
    await user.type(screen.getByTestId('manager_support-input-reply'), 'Technician confirmed site visit tomorrow.');
    await user.click(screen.getByTestId('manager_support-button-send-reply'));

    await waitFor(() => expect(capturedReplyKey).toMatch(UUID_V4_RE));
  });

  it('surfaces backend API error states without falling back to mock data and retries cleanly', async () => {
    let shouldFail = true;
    supportServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_SUPPORT_TICKETS_API.TICKETS), () => {
        if (shouldFail) {
          return HttpResponse.json(
            { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.INTERNAL_SERVER_ERROR, errorCode: 'INTERNAL_ERROR', message: 'Support API down', data: null },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Recovered', data: MOCK_SUPPORT_TICKETS });
      }),
    );

    const user = userEvent.setup();
    render(<ManagerSupportTicketsHarness><ManagerSupportTicketsMain /></ManagerSupportTicketsHarness>);
    expect(await screen.findByRole('alert')).toHaveTextContent('Support API down');

    shouldFail = false;
    await user.click(screen.getByTestId('manager_support-button-retry'));
    expect(await screen.findByText('TICK-8021')).toBeInTheDocument();
  });

  it('surfaces KPI errors independently and recovers on retry', async () => {
    let kpisFailed = true;
    supportServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_SUPPORT_TICKETS_API.STATS), () => {
        if (kpisFailed) {
          return HttpResponse.json(
            { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.INTERNAL_SERVER_ERROR, errorCode: 'STATS_OFFLINE', message: 'KPI metrics offline', data: null },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'OK', data: MOCK_SUPPORT_KPIS });
      }),
    );

    const user = userEvent.setup();
    render(<ManagerSupportTicketsHarness><ManagerSupportTicketsMain /></ManagerSupportTicketsHarness>);
    expect(await screen.findByTestId('manager_support-kpis-error')).toHaveTextContent('KPI metrics offline');

    kpisFailed = false;
    await user.click(screen.getByTestId('manager_support-kpis-retry'));
    expect(await screen.findByTestId('manager_support-kpis')).toBeInTheDocument();
  });

  it('focuses the first invalid field when submitting an empty create ticket form', async () => {
    const user = userEvent.setup();
    render(<ManagerSupportTicketsHarness><ManagerSupportTicketsMain /></ManagerSupportTicketsHarness>);
    await waitFor(() => expect(screen.getByText('TICK-8021')).toBeInTheDocument());

    await user.click(screen.getByTestId('manager_support-button-raise-ticket'));
    await user.click(screen.getByTestId('manager_support-button-submit-ticket'));

    expect(await screen.findByText('Subject must be at least 5 characters')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId('manager_support-input-subject')).toHaveFocus());
  });

  it('maps 400 validationErrors, reuses UUIDv4 key on exact retry, rotates when edited, preserves reply draft, and supports Clear Search', async () => {
    const user = userEvent.setup();
    const createKeys: Array<string | null> = [];
    let createAttempt = 0;
    let replyAttempt = 0;
    let currentTickets = [...MOCK_SUPPORT_TICKETS];

    supportServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_SUPPORT_TICKETS_API.TICKETS), () =>
        HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'OK', data: currentTickets }),
      ),
      http.post(ManagerInfrastructureMockApiUrl(MANAGER_SUPPORT_TICKETS_API.TICKETS), async ({ request }) => {
        createAttempt += 1;
        createKeys.push(request.headers.get('Idempotency-Key'));
        if (createAttempt <= 2) {
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              statusCode: StatusCodes.BAD_REQUEST,
              errorCode: 'VALIDATION_ERROR',
              message: 'Review ticket input fields',
              data: null,
              validationErrors: [{ field: 'subject', message: 'Subject already open for Studio 2' }],
            },
            { status: StatusCodes.BAD_REQUEST },
          );
        }
        const body = await request.json() as { subject: string; category: 'General Inquiry'; priority: 'MEDIUM'; description: string };
        const created = {
          id: 't-retry-1',
          ticketNumber: 'TICK-9910',
          subject: body.subject,
          category: body.category,
          priority: body.priority,
          status: 'OPEN' as const,
          createdAt: '2026-11-12T08:00:00.000Z',
          updatedAt: '2026-11-12T08:00:00.000Z',
          description: body.description,
          messages: [{ id: 'm-10', senderRole: 'MANAGER' as const, senderName: 'Gym Manager', message: body.description, sentAt: '2026-11-12T08:00:00.000Z' }],
        };
        currentTickets = [created, ...currentTickets];
        return HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Created', data: created });
      }),
      http.post(ManagerInfrastructureMockApiUrl(`${MANAGER_SUPPORT_TICKETS_API.TICKETS}/:ticketId/reply`), () => {
        replyAttempt += 1;
        return HttpResponse.json(
          { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.INTERNAL_SERVER_ERROR, errorCode: 'REPLY_FAILED', message: 'Reply gateway busy', data: null },
          { status: StatusCodes.INTERNAL_SERVER_ERROR },
        );
      }),
    );

    render(<ManagerSupportTicketsHarness><ManagerSupportTicketsMain /></ManagerSupportTicketsHarness>);
    await waitFor(() => expect(screen.getByText('TICK-8021')).toBeInTheDocument());

    await user.click(screen.getByTestId('manager_support-button-raise-ticket'));
    await user.type(screen.getByTestId('manager_support-input-subject'), 'Duplicate Studio 2 Request');
    await user.type(screen.getByTestId('manager_support-input-description'), 'Detailed operational context for ticket validation test.');
    await user.click(screen.getByTestId('manager_support-button-submit-ticket'));

    expect(await screen.findByText('Subject already open for Studio 2')).toBeInTheDocument();
    expect(screen.getByTestId('manager_support-create-modal-root-error')).toHaveTextContent('Review ticket input fields');

    await user.click(screen.getByTestId('manager_support-button-submit-ticket'));
    await waitFor(() => expect(createKeys).toHaveLength(2));
    expect(createKeys[0]).toMatch(UUID_V4_RE);
    expect(createKeys[1]).toBe(createKeys[0]);

    await user.type(screen.getByTestId('manager_support-input-subject'), ' Updated');
    await user.click(screen.getByTestId('manager_support-button-submit-ticket'));
    await waitFor(() => expect(screen.getByText('TICK-9910')).toBeInTheDocument());
    expect(createKeys).toHaveLength(3);
    expect(createKeys[2]).toMatch(UUID_V4_RE);
    expect(createKeys[2]).not.toBe(createKeys[0]);

    await user.click(screen.getByTestId(`manager_support-ticket-row-${MOCK_SUPPORT_TICKETS[0]!.id}`));
    await user.type(screen.getByTestId('manager_support-input-reply'), 'Unsent urgent update');
    await user.click(screen.getByTestId('manager_support-button-send-reply'));
    expect(await screen.findByTestId('manager_support-drawer-reply-error')).toHaveTextContent('Reply gateway busy');
    expect(screen.getByTestId('manager_support-input-reply')).toHaveValue('Unsent urgent update');
    expect(replyAttempt).toBe(1);
    await user.clear(screen.getByTestId('manager_support-input-reply'));
    await user.keyboard('{Escape}');

    await user.type(screen.getByTestId('manager_support-input-search'), 'NonMatchingTicketXYZ');
    await waitFor(() => expect(screen.getByTestId('manager_support-empty-clear-filters')).toBeInTheDocument());
    await user.click(screen.getByTestId('manager_support-clear-search'));
    await waitFor(() => expect(screen.getByText('TICK-8021')).toBeInTheDocument());
  });

  it('renders localized Hindi headings, actions, and validation messages under hi locale', async () => {
    const user = userEvent.setup();
    render(
      <ManagerSupportTicketsHarness locale="hi" messages={managerSupportTicketsMessagesHi}>
        <ManagerSupportTicketsMain />
      </ManagerSupportTicketsHarness>,
    );
    expect(await screen.findByRole('heading', { name: 'सहायता और संचालन सहायता' })).toBeInTheDocument();
    await user.click(screen.getByTestId('manager_support-button-raise-ticket'));
    await user.click(screen.getByTestId('manager_support-button-submit-ticket'));
    expect(await screen.findByText('विषय कम से कम 5 अक्षरों का होना चाहिए')).toBeInTheDocument();
  });

  it('shows closed notice and disables reply input when viewing a CLOSED ticket', async () => {
    const user = userEvent.setup();
    supportServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_SUPPORT_TICKETS_API.TICKETS), () =>
        HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Loaded',
          data: [
            {
              ...MOCK_SUPPORT_TICKETS[0]!,
              id: 't-closed-1',
              ticketNumber: 'TICK-8888',
              status: 'CLOSED',
            },
          ],
        }),
      ),
    );

    render(<ManagerSupportTicketsHarness><ManagerSupportTicketsMain /></ManagerSupportTicketsHarness>);
    expect(await screen.findByText('TICK-8888')).toBeInTheDocument();
    await user.click(screen.getByTestId('manager_support-ticket-row-t-closed-1'));
    expect(await screen.findByTestId('manager_support-drawer-closed-notice')).toHaveTextContent('closed');
    expect(screen.queryByTestId('manager_support-input-reply')).not.toBeInTheDocument();
  });
});
