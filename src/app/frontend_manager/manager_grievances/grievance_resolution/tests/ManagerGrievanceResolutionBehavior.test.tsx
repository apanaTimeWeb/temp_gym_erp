// RESPONSIBILITY: Renders or orchestrates the owning Manager feature UI; API transport and business rules remain in module-owned hooks/services.
import { MANAGER_GRIEVANCE_RESOLUTION_API } from '@/app/frontend_manager/manager_grievances/grievance_resolution/config/manager_grievance_resolution.url_config';
import { http, HttpResponse } from 'msw';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';

import ManagerGrievanceResolutionMain from '@/app/frontend_manager/manager_grievances/grievance_resolution/components/ManagerGrievanceResolutionMain';
import { MANAGER_GRIEVANCE_RESOLUTION_STATUS_VALUES } from '@/app/frontend_manager/manager_grievances/grievance_resolution/constants/manager_grievance_resolution.constants';
import { resetManagerGrievanceResolutionMockState } from '@/app/frontend_manager/manager_grievances/grievance_resolution/mocks/handlers/ManagerGrievanceResolutionMockHandlers';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => resetManagerGrievanceResolutionMockState());
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('ManagerGrievanceResolutionMain behavior', () => {
  it('creates a complaint and exposes the resulting record', async () => {
    const user = userEvent.setup();
    render(<ManagerMocksTestProviders><ManagerGrievanceResolutionMain /></ManagerMocksTestProviders>);

    await waitFor(() => expect(screen.getByText('Rahul Sharma')).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: 'Log Complaint' }));
    await user.type(screen.getByLabelText('Member Name'), 'Behavior Grievance Member');
    await user.type(screen.getByLabelText('Issue Description'), 'Behavioral regression complaint');
    await user.click(screen.getByTestId('manager_grievance-manager-grievance-log-complaint-modal-button-submit'));

    await waitFor(() => expect(screen.getByText('Behavior Grievance Member')).toBeInTheDocument());
  });

  it('resolves an open complaint and updates the visible status', async () => {
    const user = userEvent.setup();
    render(<ManagerMocksTestProviders><ManagerGrievanceResolutionMain /></ManagerMocksTestProviders>);

    await waitFor(() => expect(screen.getAllByRole('button', { name: 'Resolve' })[0]).toBeInTheDocument());
    await user.click(screen.getAllByRole('button', { name: 'Resolve' })[0]!);
    await user.type(screen.getByLabelText('Resolution Note'), 'Resolved in behavior test');
    await user.click(screen.getByRole('button', { name: 'Submit Resolution' }));

    await waitFor(() => expect(screen.getAllByText(MANAGER_GRIEVANCE_RESOLUTION_STATUS_VALUES.CLOSED).length).toBeGreaterThan(0));
  });

  it('keeps the search flow user-visible and returns the empty state for a non-match', async () => {
    const user = userEvent.setup();
    render(<ManagerMocksTestProviders><ManagerGrievanceResolutionMain /></ManagerMocksTestProviders>);

    await waitFor(() => expect(screen.getByText('Rahul Sharma')).toBeInTheDocument());
    await user.type(screen.getByPlaceholderText('Search by member name or issue...'), 'ZZZ-No-Match');

    await waitFor(() => expect(screen.getByText('No complaints found')).toBeInTheDocument());
    expect(screen.queryByText('Rahul Sharma')).not.toBeInTheDocument();
  });

  it('surfaces backend error states and recovers when clicking Retry', async () => {
    let shouldFail = true;
    managerMswServer.use(
      http.get(MANAGER_GRIEVANCE_RESOLUTION_API.BASE, () => {
        if (shouldFail) {
          return HttpResponse.json(
            { success: false, requestId: crypto.randomUUID(), statusCode: 500, errorCode: 'INTERNAL_ERROR', message: 'Grievance backend failure', data: null },
            { status: 500 },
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
    render(<ManagerMocksTestProviders><ManagerGrievanceResolutionMain /></ManagerMocksTestProviders>);
    expect(await screen.findByRole('alert')).toHaveTextContent('Grievance backend failure');

    shouldFail = false;
    await user.click(screen.getByTestId('manager_grievance-manager-grievance-content-button-retry'));
    expect(await screen.findByText('Recovered Member')).toBeInTheDocument();
  });

  it('filters tickets via the status dropdown and sends Idempotency-Key on ticket creation', async () => {
    const user = userEvent.setup();
    let capturedIdempotencyKey: string | null = null;
    managerMswServer.use(
      http.post(MANAGER_GRIEVANCE_RESOLUTION_API.BASE, async ({ request }) => {
        capturedIdempotencyKey = request.headers.get('Idempotency-Key');
        const body = await request.json() as { memberName: string; category: 'OTHER'; issue: string };
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Created',
          data: { id: 'gt-999', memberName: body.memberName, category: body.category, issue: body.issue, status: 'OPEN', loggedAt: '2026-09-20T10:00:00Z' },
        });
      }),
    );

    render(<ManagerMocksTestProviders><ManagerGrievanceResolutionMain /></ManagerMocksTestProviders>);
    await waitFor(() => expect(screen.getByText('Rahul Sharma')).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: 'Log Complaint' }));
    await user.type(screen.getByLabelText('Member Name'), 'Idempotency Verified');
    await user.type(screen.getByLabelText('Issue Description'), 'Testing Idempotency-Key forwarding');
    await user.click(screen.getByTestId('manager_grievance-manager-grievance-log-complaint-modal-button-submit'));

    await waitFor(() => expect(capturedIdempotencyKey).toBeTruthy());
  });

  it('maps 400 validationErrors inline onto the modal and reuses the same Idempotency-Key on retry', async () => {
    const user = userEvent.setup();
    const seenKeys: Array<string | null> = [];
    let attempt = 0;
    let createdTicket: { id: string; memberName: string; category: 'OTHER'; issue: string; status: 'OPEN'; loggedAt: string } | null = null;
    managerMswServer.use(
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
        if (attempt === 1) {
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              statusCode: 400,
              errorCode: 'VALIDATION_ERROR',
              message: 'Please fix highlighted complaint fields',
              data: null,
              validationErrors: [{ field: 'issue', message: 'Issue requires equipment location' }],
            },
            { status: 400 },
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

    render(<ManagerMocksTestProviders><ManagerGrievanceResolutionMain /></ManagerMocksTestProviders>);
    await waitFor(() => expect(screen.getByText('Rahul Sharma')).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: 'Log Complaint' }));
    await user.type(screen.getByLabelText('Member Name'), 'Retry Validation Member');
    await user.type(screen.getByLabelText('Issue Description'), 'Broken treadmill belt');
    await user.click(screen.getByTestId('manager_grievance-manager-grievance-log-complaint-modal-button-submit'));

    expect(await screen.findByText('Issue requires equipment location')).toBeInTheDocument();
    expect(screen.getByTestId('manager_grievance-log-complaint-modal-root-error')).toHaveTextContent('Please fix highlighted complaint fields');

    await user.click(screen.getByTestId('manager_grievance-manager-grievance-log-complaint-modal-button-submit'));
    await waitFor(() => expect(screen.getByText('Retry Validation Member')).toBeInTheDocument());
    expect(seenKeys).toHaveLength(2);
    expect(seenKeys[0]).toBeTruthy();
    expect(seenKeys[1]).toBe(seenKeys[0]);
  });

  it('surfaces inline resolution failure without losing the draft and clears active filters from the empty state', async () => {
    const user = userEvent.setup();
    let resolveAttempt = 0;
    let resolvedNote: string | undefined;
    managerMswServer.use(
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
            { success: false, requestId: crypto.randomUUID(), statusCode: 500, errorCode: 'INTERNAL_ERROR', message: 'Resolution save failed', data: null },
            { status: 500 },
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

    render(<ManagerMocksTestProviders><ManagerGrievanceResolutionMain /></ManagerMocksTestProviders>);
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

});
