// RESPONSIBILITY: Exercises maintenance requests UI flows end-to-end against module-local MSW handlers and isolated harness.
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import ManagerMaintenanceRequestsMain from '@/app/frontend_manager/manager_maintenance/maintenance_requests/components/ManagerMaintenanceRequestsMain';
import { MANAGER_MAINTENANCE_REQUESTS_API } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/config/manager_maintenance_requests.url_config';
import enMessages from '@/app/frontend_manager/manager_maintenance/maintenance_requests/locales/manager_maintenance_requests_en.json';
import hiMessages from '@/app/frontend_manager/manager_maintenance/maintenance_requests/locales/manager_maintenance_requests_hi.json';
import {
  managerMaintenanceMockHandlers,
  resetManagerMaintenanceRequestsMockState,
} from '@/app/frontend_manager/manager_maintenance/maintenance_requests/mocks/handlers/ManagerMaintenanceRequestsMockHandlers';
import { ManagerMaintenanceRequestsHarness } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/tests/harness/ManagerMaintenanceRequestsHarness';

const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const sessionHandler = http.get('*/frontend_auth/auth/token', () =>
  HttpResponse.json({
    success: true,
    requestId: crypto.randomUUID(),
    message: 'Authenticated',
    data: {
      authenticated: true,
      user: {
        id: 'mgr-1',
        name: 'Test Manager',
        email: 'manager@example.com',
        role: 'MANAGER',
        tenantId: 'gym-1',
      },
    },
  }),
);

const server = setupServer(sessionHandler, ...managerMaintenanceMockHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => resetManagerMaintenanceRequestsMockState());
afterEach(() => {
  server.resetHandlers();
  server.events.removeAllListeners('request:start');
});
afterAll(() => server.close());

describe('ManagerMaintenanceRequestsMain behavior', () => {
  it('validates empty submit with focus move and creates an issue with UUIDv4 Idempotency-Key', async () => {
    const user = userEvent.setup();
    let capturedKey: string | null = null;
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'POST' && request.url.endsWith(MANAGER_MAINTENANCE_REQUESTS_API.BASE)) {
        capturedKey = request.headers.get('Idempotency-Key');
      }
    });

    render(
      <ManagerMaintenanceRequestsHarness locale="en" messages={enMessages}>
        <ManagerMaintenanceRequestsMain />
      </ManagerMaintenanceRequestsHarness>,
    );

    await waitFor(() => expect(screen.getByText('Treadmill wire broken')).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: 'Log Issue' }));

    const submitButtons = screen.getAllByRole('button', { name: 'Log Issue' });
    await user.click(submitButtons[submitButtons.length - 1]!);
    expect(await screen.findByText('Title is required')).toBeInTheDocument();
    expect(document.activeElement?.id).toBe('manager-maintenance-title');

    await user.type(screen.getByLabelText('Issue Title'), 'Behavior Maintenance Issue');
    await user.type(screen.getByLabelText('Equipment / Area'), 'Behavior Test Area');
    const finalSubmitButtons = screen.getAllByRole('button', { name: 'Log Issue' });
    await user.click(finalSubmitButtons[finalSubmitButtons.length - 1]!);

    await waitFor(() => {
      expect(capturedKey).toMatch(UUID_V4_PATTERN);
      expect(screen.getByText('Behavior Maintenance Issue')).toBeInTheDocument();
    });
  });

  it('confirms physical verification and resolves an open issue with UUIDv4 Idempotency-Key', async () => {
    const user = userEvent.setup();
    let capturedResolveKey: string | null = null;
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'POST' && request.url.includes('/resolve')) {
        capturedResolveKey = request.headers.get('Idempotency-Key');
      }
    });

    render(
      <ManagerMaintenanceRequestsHarness locale="en" messages={enMessages}>
        <ManagerMaintenanceRequestsMain />
      </ManagerMaintenanceRequestsHarness>,
    );

    await waitFor(() => expect(screen.getAllByRole('button', { name: /Mark as Resolved/i }).length).toBe(2));
    expect(screen.getAllByText('Resolved')).toHaveLength(1);

    await user.click(screen.getAllByRole('button', { name: /Mark as Resolved/i })[0]!);
    expect(await screen.findByText('Confirm Physical Repair Verification')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Verify & Mark Operational' }));

    await waitFor(() => {
      expect(capturedResolveKey).toMatch(UUID_V4_PATTERN);
      expect(screen.getAllByText('Resolved')).toHaveLength(2);
    });
  });

  it('surfaces backend errors without fake mock fallback and recovers on retry', async () => {
    const user = userEvent.setup();
    let shouldFail = true;
    server.use(
      http.get(MANAGER_MAINTENANCE_REQUESTS_API.BASE, () => {
        if (shouldFail) {
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
              errorCode: 'MAINTENANCE_DOWN',
              message: 'Maintenance backend unavailable',
              data: null,
            },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Loaded',
          data: [],
          meta: { total: 0, page: 1, limit: 50, totalPages: 1, hasNextPage: false, hasPrevPage: false },
        });
      }),
    );

    render(
      <ManagerMaintenanceRequestsHarness locale="en" messages={enMessages}>
        <ManagerMaintenanceRequestsMain />
      </ManagerMaintenanceRequestsHarness>,
    );
    expect(await screen.findByText('We could not load maintenance issues right now.')).toBeInTheDocument();
    expect(screen.getByText('Maintenance backend unavailable')).toBeInTheDocument();

    shouldFail = false;
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('No maintenance issues found')).toBeInTheDocument();
  });

  it('maps backend 400 validationErrors to modal fields, focuses errored field, and reuses Idempotency-Key on retry', async () => {
    const user = userEvent.setup();
    const capturedKeys: (string | null)[] = [];
    let attempt = 0;
    let createdTicket: Record<string, unknown> | null = null;

    server.use(
      http.get(MANAGER_MAINTENANCE_REQUESTS_API.BASE, () => {
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Loaded',
          data: createdTicket
            ? [createdTicket]
            : [
                {
                  id: 'mt-seed-1',
                  title: 'Treadmill wire broken',
                  equipment: 'Treadmill 3',
                  status: 'OPEN',
                  priority: 'HIGH',
                  reportedAt: '2026-10-01T08:00:00.000Z',
                },
              ],
          meta: { total: 1, page: 1, limit: 50, totalPages: 1, hasNextPage: false, hasPrevPage: false },
        });
      }),
      http.post(MANAGER_MAINTENANCE_REQUESTS_API.BASE, async ({ request }) => {
        attempt += 1;
        capturedKeys.push(request.headers.get('Idempotency-Key'));
        if (attempt === 1) {
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              statusCode: StatusCodes.BAD_REQUEST,
              errorCode: 'VALIDATION_ERROR',
              message: 'Validation failed',
              validationErrors: [{ field: 'equipment', message: 'Equipment identifier not found in branch' }],
              data: null,
            },
            { status: StatusCodes.BAD_REQUEST },
          );
        }
        const body = (await request.json()) as { title: string; equipment: string; priority: 'LOW' | 'MEDIUM' | 'HIGH' };
        createdTicket = {
          id: 'mt-retry-1',
          title: body.title,
          equipment: body.equipment,
          status: 'OPEN',
          priority: body.priority,
          reportedAt: '2026-10-01T10:00:00.000Z',
        };
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Issue logged',
          data: createdTicket,
        });
      }),
    );

    render(
      <ManagerMaintenanceRequestsHarness locale="en" messages={enMessages}>
        <ManagerMaintenanceRequestsMain />
      </ManagerMaintenanceRequestsHarness>,
    );
    await waitFor(() => expect(screen.getByText('Treadmill wire broken')).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: 'Log Issue' }));
    await user.type(screen.getByLabelText('Issue Title'), 'Cable Machine Snapped');
    await user.type(screen.getByLabelText('Equipment / Area'), 'Cable Tower 2');
    const submitButtons = screen.getAllByRole('button', { name: 'Log Issue' });
    await user.click(submitButtons[submitButtons.length - 1]!);

    expect(await screen.findByText('Equipment identifier not found in branch')).toBeInTheDocument();
    expect(screen.getByTestId('manager_maintenance-log-issue-modal-root-error')).toBeInTheDocument();
    await waitFor(() => expect(document.activeElement?.id).toBe('manager-maintenance-equipment'));

    const retrySubmitButtons = screen.getAllByRole('button', { name: 'Log Issue' });
    await user.click(retrySubmitButtons[retrySubmitButtons.length - 1]!);

    await waitFor(() => {
      expect(screen.queryByTestId('manager_maintenance-managermaintenancelogissuemodal-dialog')).not.toBeInTheDocument();
      expect(screen.getByText('Cable Machine Snapped')).toBeInTheDocument();
    });
    expect(capturedKeys).toHaveLength(2);
    expect(capturedKeys[0]).toMatch(UUID_V4_PATTERN);
    expect(capturedKeys[0]).toBe(capturedKeys[1]);
  });

  it('renders localized Hindi heading, CTA, and validation errors', async () => {
    const user = userEvent.setup();
    render(
      <ManagerMaintenanceRequestsHarness locale="hi" messages={hiMessages}>
        <ManagerMaintenanceRequestsMain />
      </ManagerMaintenanceRequestsHarness>,
    );

    expect(await screen.findByRole('heading', { name: hiMessages.MANAGER_MAINTENANCE_REQUESTS.COPY_MAINTENANCE })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: hiMessages.MANAGER_MAINTENANCE_REQUESTS.COPY_LOG_ISSUE }));
    const submitButtons = screen.getAllByRole('button', { name: hiMessages.MANAGER_MAINTENANCE_REQUESTS.COPY_LOG_ISSUE });
    await user.click(submitButtons[submitButtons.length - 1]!);
    expect(await screen.findByText(hiMessages.MANAGER_MAINTENANCE_REQUESTS.VALIDATION_TITLE_REQUIRED)).toBeInTheDocument();
    expect(document.activeElement?.id).toBe('manager-maintenance-title');
  });

  it('supports CRITICAL priority and terminal COMPLETED/CANCELLED statuses without showing Resolve button', async () => {
    server.use(
      http.get(MANAGER_MAINTENANCE_REQUESTS_API.BASE, () =>
        HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Loaded',
          data: [
            { id: 'mt-crit', title: 'Electrical spark on rack', equipment: 'Power Rack 1', status: 'OPEN', priority: 'CRITICAL', reportedAt: '2026-10-01T08:00:00.000Z' },
            { id: 'mt-done', title: 'AC filter replaced', equipment: 'AC Unit 2', status: 'COMPLETED', priority: 'LOW', reportedAt: '2026-09-29T08:00:00.000Z' },
            { id: 'mt-cancel', title: 'Duplicate report', equipment: 'Bench 4', status: 'CANCELLED', priority: 'MEDIUM', reportedAt: '2026-09-28T08:00:00.000Z' },
          ],
          meta: { total: 3, page: 1, limit: 50, totalPages: 1, hasNextPage: false, hasPrevPage: false },
        }),
      ),
    );

    render(
      <ManagerMaintenanceRequestsHarness locale="en" messages={enMessages}>
        <ManagerMaintenanceRequestsMain />
      </ManagerMaintenanceRequestsHarness>,
    );

    expect(await screen.findByText('Electrical spark on rack')).toBeInTheDocument();
    expect(screen.getByText('Completed')).toBeInTheDocument();
    expect(screen.getByText('Cancelled')).toBeInTheDocument();
    expect(screen.getByTestId('manager_maintenance-manager-maintenance-content-button-resolve-mt-crit')).toBeInTheDocument();
    expect(screen.queryByTestId('manager_maintenance-manager-maintenance-content-button-resolve-mt-done')).not.toBeInTheDocument();
    expect(screen.queryByTestId('manager_maintenance-manager-maintenance-content-button-resolve-mt-cancel')).not.toBeInTheDocument();
  });
});
