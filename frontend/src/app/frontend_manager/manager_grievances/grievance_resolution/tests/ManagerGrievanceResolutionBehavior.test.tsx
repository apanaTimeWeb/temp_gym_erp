// RESPONSIBILITY: Verifies Grievance Resolution user-visible flows using a module-local MSW server and isolated harness.
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import ManagerGrievanceResolutionMain from '@/app/frontend_manager/manager_grievances/grievance_resolution/components/ManagerGrievanceResolutionMain';
import { MANAGER_GRIEVANCE_RESOLUTION_API } from '@/app/frontend_manager/manager_grievances/grievance_resolution/config/manager_grievance_resolution.url_config';
import { MANAGER_GRIEVANCE_RESOLUTION_STATUS_VALUES } from '@/app/frontend_manager/manager_grievances/grievance_resolution/constants/manager_grievance_resolution.constants';
import managerGrievanceMessagesHi from '@/app/frontend_manager/manager_grievances/grievance_resolution/locales/manager_grievance_resolution_hi.json';
import {
  managerGrievanceMockHandlers,
  resetManagerGrievanceResolutionMockState,
} from '@/app/frontend_manager/manager_grievances/grievance_resolution/mocks/handlers/ManagerGrievanceResolutionMockHandlers';
import { ManagerGrievanceResolutionHarness } from '@/app/frontend_manager/manager_grievances/grievance_resolution/tests/harness/ManagerGrievanceResolutionHarness';

const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const sessionHandler = http.get('*/frontend_auth/auth/token', () =>
  HttpResponse.json({
    success: true,
    requestId: '11111111-1111-4111-8111-111111111111',
    message: 'Authenticated',
    data: {
      authenticated: true,
      user: {
        id: 'mgr-grievance-1',
        name: 'Test Manager',
        email: 'manager@example.com',
        role: 'MANAGER',
        tenantId: 'tenant-grievance-1',
      },
    },
  }),
);

const grievanceServer = setupServer(sessionHandler, ...managerGrievanceMockHandlers);

beforeAll(() => grievanceServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => resetManagerGrievanceResolutionMockState());
afterEach(() => {
  grievanceServer.resetHandlers();
  window.history.replaceState({}, '', '/frontend_manager/manager_grievances/grievance_resolution');
});
afterAll(() => grievanceServer.close());

describe('ManagerGrievanceResolutionMain behavior', () => {
  it('creates a complaint and exposes the resulting record', async () => {
    const user = userEvent.setup();
    render(<ManagerGrievanceResolutionHarness><ManagerGrievanceResolutionMain /></ManagerGrievanceResolutionHarness>);

    await waitFor(() => expect(screen.getByText('Rahul Sharma')).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: 'Log Complaint' }));
    await user.type(screen.getByLabelText('Member Name'), 'Behavior Grievance Member');
    await user.type(screen.getByLabelText('Issue Description'), 'Behavioral regression complaint');
    await user.click(screen.getByTestId('manager_grievance-manager-grievance-log-complaint-modal-button-submit'));

    await waitFor(() => expect(screen.getByText('Behavior Grievance Member')).toBeInTheDocument());
  });

  it('resolves an open complaint and updates the visible status', async () => {
    const user = userEvent.setup();
    render(<ManagerGrievanceResolutionHarness><ManagerGrievanceResolutionMain /></ManagerGrievanceResolutionHarness>);

    await waitFor(() => expect(screen.getAllByRole('button', { name: 'Resolve' })[0]).toBeInTheDocument());
    await user.click(screen.getAllByRole('button', { name: 'Resolve' })[0]!);
    await user.type(screen.getByLabelText('Resolution Note'), 'Resolved in behavior test');
    await user.click(screen.getByRole('button', { name: 'Submit Resolution' }));

    await waitFor(() => expect(screen.getAllByText(MANAGER_GRIEVANCE_RESOLUTION_STATUS_VALUES.CLOSED).length).toBeGreaterThan(0));
  });

  it('keeps the search flow user-visible, supports Clear Search, and returns the empty state for a non-match', async () => {
    const user = userEvent.setup();
    render(<ManagerGrievanceResolutionHarness><ManagerGrievanceResolutionMain /></ManagerGrievanceResolutionHarness>);

    await waitFor(() => expect(screen.getByText('Rahul Sharma')).toBeInTheDocument());
    const searchInput = screen.getByPlaceholderText('Search by member name or issue...');
    await user.type(searchInput, 'ZZZ-No-Match');

    await waitFor(() => expect(screen.getByText('No complaints found')).toBeInTheDocument());
    expect(screen.queryByText('Rahul Sharma')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    await waitFor(() => expect(screen.getByText('Rahul Sharma')).toBeInTheDocument());
  });

  it('surfaces backend error states and recovers when clicking Retry', async () => {
    let shouldFail = true;
    grievanceServer.use(
      http.get(MANAGER_GRIEVANCE_RESOLUTION_API.BASE, () => {
        if (shouldFail) {
          return HttpResponse.json(
            { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.INTERNAL_SERVER_ERROR, errorCode: 'INTERNAL_ERROR', message: 'Grievance backend failure', data: null },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Recovered',
          data: [{ id: 'gt-recovered', memberName: 'Recovered Member', category: 'HYGIENE', issue: 'Recovered issue', status: 'OPEN', loggedAt: '2026-09-19T08:30:00Z' }],
        });
      }),
    );

    const user = userEvent.setup();
    render(<ManagerGrievanceResolutionHarness><ManagerGrievanceResolutionMain /></ManagerGrievanceResolutionHarness>);
    expect(await screen.findByRole('alert')).toHaveTextContent('Grievance backend failure');

    shouldFail = false;
    await user.click(screen.getByTestId('manager_grievance-manager-grievance-content-button-retry'));
    expect(await screen.findByText('Recovered Member')).toBeInTheDocument();
  });

  it('focuses the first invalid field when submitting an empty complaint form', async () => {
    const user = userEvent.setup();
    render(<ManagerGrievanceResolutionHarness><ManagerGrievanceResolutionMain /></ManagerGrievanceResolutionHarness>);
    await waitFor(() => expect(screen.getByText('Rahul Sharma')).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: 'Log Complaint' }));
    await user.click(screen.getByTestId('manager_grievance-manager-grievance-log-complaint-modal-button-submit'));

    expect(await screen.findByText('Member name is required')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText('Member Name')).toHaveFocus());
  });

  it('maps 400 validationErrors inline, reuses UUIDv4 Idempotency-Key on exact retry, and rotates when edited', async () => {
    const user = userEvent.setup();
    const seenKeys: Array<string | null> = [];
    let attempt = 0;
    let createdTicket: { id: string; memberName: string; category: 'OTHER'; issue: string; status: 'OPEN'; loggedAt: string } | null = null;
    grievanceServer.use(
      http.get(MANAGER_GRIEVANCE_RESOLUTION_API.BASE, () =>
        HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Loaded',
          data: createdTicket
            ? [createdTicket]
            : [{ id: 'gt1', memberName: 'Rahul Sharma', category: 'HYGIENE', issue: 'Washroom smells bad', status: 'OPEN', loggedAt: '2026-09-19T08:30:00Z' }],
        }),
      ),
      http.post(MANAGER_GRIEVANCE_RESOLUTION_API.BASE, async ({ request }) => {
        attempt += 1;
        seenKeys.push(request.headers.get('Idempotency-Key'));
        if (attempt <= 2) {
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              statusCode: StatusCodes.BAD_REQUEST,
              errorCode: 'VALIDATION_ERROR',
              message: 'Please fix highlighted complaint fields',
              data: null,
              validationErrors: [{ field: 'issue', message: 'Issue requires equipment location' }],
            },
            { status: StatusCodes.BAD_REQUEST },
          );
        }
        const body = await request.json() as { memberName: string; category: 'OTHER'; issue: string };
        createdTicket = { id: 'gt-retried', memberName: body.memberName, category: body.category, issue: body.issue, status: 'OPEN', loggedAt: '2026-09-21T10:00:00Z' };
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Created',
          data: createdTicket,
        });
      }),
    );

    render(<ManagerGrievanceResolutionHarness><ManagerGrievanceResolutionMain /></ManagerGrievanceResolutionHarness>);
    await waitFor(() => expect(screen.getByText('Rahul Sharma')).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: 'Log Complaint' }));
    await user.type(screen.getByLabelText('Member Name'), 'Retry Validation Member');
    await user.type(screen.getByLabelText('Issue Description'), 'Broken treadmill belt');
    await user.click(screen.getByTestId('manager_grievance-manager-grievance-log-complaint-modal-button-submit'));

    expect(await screen.findByText('Issue requires equipment location')).toBeInTheDocument();
    expect(screen.getByTestId('manager_grievance-log-complaint-modal-root-error')).toHaveTextContent('Please fix highlighted complaint fields');

    // Exact retry reuses the same UUIDv4 key.
    await user.click(screen.getByTestId('manager_grievance-manager-grievance-log-complaint-modal-button-submit'));
    await waitFor(() => expect(seenKeys).toHaveLength(2));
    expect(seenKeys[0]).toMatch(UUID_V4_RE);
    expect(seenKeys[1]).toBe(seenKeys[0]);

    // Modifying payload rotates to a fresh UUIDv4 key.
    await user.type(screen.getByLabelText('Issue Description'), ' - Floor 2');
    await user.click(screen.getByTestId('manager_grievance-manager-grievance-log-complaint-modal-button-submit'));
    await waitFor(() => expect(screen.getByText('Retry Validation Member')).toBeInTheDocument());
    expect(seenKeys).toHaveLength(3);
    expect(seenKeys[2]).toMatch(UUID_V4_RE);
    expect(seenKeys[2]).not.toBe(seenKeys[0]);
  });

  it('surfaces inline resolution failure without losing the draft and clears active filters from the empty state', async () => {
    const user = userEvent.setup();
    let resolveAttempt = 0;
    let resolvedNote: string | undefined;
    grievanceServer.use(
      http.get(MANAGER_GRIEVANCE_RESOLUTION_API.BASE, () =>
        HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Loaded',
          data: [
            resolvedNote
              ? { id: 'gt1', memberName: 'Rahul Sharma', category: 'HYGIENE', issue: 'Washroom smells bad and no handwash', status: 'CLOSED', loggedAt: '2026-09-19T08:30:00Z', resolvedAt: '2026-09-21T12:00:00Z', resolutionNote: resolvedNote }
              : { id: 'gt1', memberName: 'Rahul Sharma', category: 'HYGIENE', issue: 'Washroom smells bad and no handwash', status: 'OPEN', loggedAt: '2026-09-19T08:30:00Z' },
          ],
        }),
      ),
      http.post(MANAGER_GRIEVANCE_RESOLUTION_API.RESOLVE('gt1'), async ({ request }) => {
        resolveAttempt += 1;
        if (resolveAttempt === 1) {
          return HttpResponse.json(
            { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.INTERNAL_SERVER_ERROR, errorCode: 'INTERNAL_ERROR', message: 'Resolution save failed', data: null },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        const body = await request.json() as { resolutionNote: string };
        resolvedNote = body.resolutionNote;
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Resolved',
          data: { id: 'gt1', memberName: 'Rahul Sharma', category: 'HYGIENE', issue: 'Washroom smells bad and no handwash', status: 'CLOSED', loggedAt: '2026-09-19T08:30:00Z', resolvedAt: '2026-09-21T12:00:00Z', resolutionNote: resolvedNote },
        });
      }),
    );

    render(<ManagerGrievanceResolutionHarness><ManagerGrievanceResolutionMain /></ManagerGrievanceResolutionHarness>);
    await waitFor(() => expect(screen.getAllByRole('button', { name: 'Resolve' })[0]).toBeInTheDocument());

    await user.click(screen.getByTestId('manager_grievance-grievance-managergrievancecontent-button-resolve-gt1'));
    await user.type(screen.getByTestId('manager_grievance-grievance-managergrievancecontent-textarea-resolution-gt1'), 'Cleaned and restocked dispenser');
    await user.click(screen.getByTestId('manager_grievance-grievance-managergrievancecontent-button-confirm-gt1'));

    expect(await screen.findByTestId('manager_grievance-resolve-error-gt1')).toHaveTextContent('Resolution save failed');
    expect(screen.getByTestId('manager_grievance-grievance-managergrievancecontent-textarea-resolution-gt1')).toHaveValue('Cleaned and restocked dispenser');

    await user.click(screen.getByTestId('manager_grievance-grievance-managergrievancecontent-button-confirm-gt1'));
    await waitFor(() => expect(screen.getByTestId('manager_grievance-grievance-managergrievancecontent-status-reported-gt1')).toBeInTheDocument());

    await user.type(screen.getByPlaceholderText('Search by member name or issue...'), 'NonMatchingToken');
    await waitFor(() => expect(screen.getByTestId('manager_grievance-empty-clear-filters')).toBeInTheDocument());
    await user.click(screen.getByTestId('manager_grievance-empty-clear-filters'));
    await waitFor(() => expect(screen.getByText('Rahul Sharma')).toBeInTheDocument());
  });

  it('renders localized Hindi headings, actions, and validation messages under hi locale', async () => {
    const user = userEvent.setup();
    render(
      <ManagerGrievanceResolutionHarness locale="hi" messages={managerGrievanceMessagesHi}>
        <ManagerGrievanceResolutionMain />
      </ManagerGrievanceResolutionHarness>,
    );
    expect(await screen.findByRole('heading', { name: 'शिकायतें' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'शिकायत दर्ज करें' }));
    await user.click(screen.getByTestId('manager_grievance-manager-grievance-log-complaint-modal-button-submit'));
    expect(await screen.findByText('सदस्य का नाम आवश्यक है')).toBeInTheDocument();
  });

  it('accepts backend INVESTIGATING and RESOLVED statuses cleanly and hides Resolve button on terminal RESOLVED tickets', async () => {
    grievanceServer.use(
      http.get(MANAGER_GRIEVANCE_RESOLUTION_API.BASE, () =>
        HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Loaded',
          data: [
            { id: 'gt-inv', memberName: 'Investigating Member', category: 'EQUIPMENT', issue: 'Cable frayed', status: 'INVESTIGATING', loggedAt: '2026-09-20T08:00:00Z' },
            { id: 'gt-res', memberName: 'Resolved Member', category: 'HYGIENE', issue: 'Mirror cracked', status: 'RESOLVED', loggedAt: '2026-09-18T08:00:00Z', resolutionNote: 'Replaced mirror' },
          ],
        }),
      ),
    );

    render(<ManagerGrievanceResolutionHarness><ManagerGrievanceResolutionMain /></ManagerGrievanceResolutionHarness>);
    expect(await screen.findByText('Investigating Member')).toBeInTheDocument();
    expect(screen.getByText('Resolved Member')).toBeInTheDocument();
    expect(screen.getByTestId('manager_grievance-grievance-managergrievancecontent-button-resolve-gt-inv')).toBeInTheDocument();
    expect(screen.queryByTestId('manager_grievance-grievance-managergrievancecontent-button-resolve-gt-res')).not.toBeInTheDocument();
  });
});
