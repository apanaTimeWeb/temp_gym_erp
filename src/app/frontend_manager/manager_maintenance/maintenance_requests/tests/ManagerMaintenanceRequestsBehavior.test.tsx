// RESPONSIBILITY: Renders or orchestrates the owning Manager feature UI; API transport and business rules remain in module-owned hooks/services.
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';

import ManagerMaintenanceRequestsMain from '@/app/frontend_manager/manager_maintenance/maintenance_requests/components/ManagerMaintenanceRequestsMain';
import { MANAGER_MAINTENANCE_REQUESTS_API } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/config/manager_maintenance_requests.url_config';
import { resetManagerMaintenanceRequestsMockState } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/mocks/handlers/ManagerMaintenanceRequestsMockHandlers';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => resetManagerMaintenanceRequestsMockState());
afterEach(() => {
  managerMswServer.resetHandlers();
  managerMswServer.events.removeAllListeners('request:start');
});
afterAll(() => managerMswServer.close());

describe('ManagerMaintenanceRequestsMain behavior', () => {
  it('validates and creates an issue with an Idempotency-Key header', async () => {
    const user = userEvent.setup();
    let capturedKey: string | null = null;
    managerMswServer.events.on('request:start', ({ request }) => {
      if (request.method === 'POST' && request.url.endsWith(MANAGER_MAINTENANCE_REQUESTS_API.BASE)) {
        capturedKey = request.headers.get('Idempotency-Key');
      }
    });

    render(<ManagerMocksTestProviders><ManagerMaintenanceRequestsMain /></ManagerMocksTestProviders>);

    await waitFor(() => expect(screen.getByText('Treadmill wire broken')).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: 'Log Issue' }));

    const submitButtons = screen.getAllByRole('button', { name: 'Log Issue' });
    await user.click(submitButtons[submitButtons.length - 1]!);
    expect(await screen.findByText('Title is required')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Issue Title'), 'Behavior Maintenance Issue');
    await user.type(screen.getByLabelText('Equipment / Area'), 'Behavior Test Area');
    const finalSubmitButtons = screen.getAllByRole('button', { name: 'Log Issue' });
    await user.click(finalSubmitButtons[finalSubmitButtons.length - 1]!);

    await waitFor(() => {
      expect(capturedKey).toBeTruthy();
      expect(screen.getByText('Behavior Maintenance Issue')).toBeInTheDocument();
    });
  });

  it('confirms physical verification and resolves an open issue', async () => {
    const user = userEvent.setup();
    let capturedResolveKey: string | null = null;
    managerMswServer.events.on('request:start', ({ request }) => {
      if (request.method === 'POST' && request.url.includes('/resolve')) {
        capturedResolveKey = request.headers.get('Idempotency-Key');
      }
    });

    render(<ManagerMocksTestProviders><ManagerMaintenanceRequestsMain /></ManagerMocksTestProviders>);

    await waitFor(() => expect(screen.getAllByRole('button', { name: /Mark as Resolved/i }).length).toBe(2));
    expect(screen.getAllByText('Resolved')).toHaveLength(1);

    await user.click(screen.getAllByRole('button', { name: /Mark as Resolved/i })[0]!);
    expect(await screen.findByText('Confirm Physical Repair Verification')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Verify & Mark Operational' }));

    await waitFor(() => {
      expect(capturedResolveKey).toBeTruthy();
      expect(screen.getAllByText('Resolved')).toHaveLength(2);
    });
  });

  it('surfaces backend errors without fake mock fallback and recovers on retry', async () => {
    const user = userEvent.setup();
    let shouldFail = true;
    managerMswServer.use(
      http.get(MANAGER_MAINTENANCE_REQUESTS_API.BASE, () => {
        if (shouldFail) {
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              statusCode: 500,
              errorCode: 'MAINTENANCE_DOWN',
              message: 'Maintenance backend unavailable',
              data: null,
            },
            { status: 500 },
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

    render(<ManagerMocksTestProviders><ManagerMaintenanceRequestsMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('We could not load maintenance issues right now.')).toBeInTheDocument();
    expect(screen.getByText('Maintenance backend unavailable')).toBeInTheDocument();

    shouldFail = false;
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('No maintenance issues found')).toBeInTheDocument();
  });

  it('maps backend 400 validationErrors to modal fields and reuses Idempotency-Key on retry', async () => {
    const user = userEvent.setup();
    const capturedKeys: (string | null)[] = [];
    let attempt = 0;
    let createdTicket: Record<string, unknown> | null = null;

    managerMswServer.use(
      http.get(MANAGER_MAINTENANCE_REQUESTS_API.BASE, () => {
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Loaded',
          data: createdTicket ? [createdTicket] : [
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
              statusCode: 400,
              errorCode: 'VALIDATION_ERROR',
              message: 'Validation failed',
              validationErrors: [{ field: 'equipment', message: 'Equipment identifier not found in branch' }],
              data: null,
            },
            { status: 400 },
          );
        }
        const body = await request.json() as { title: string; equipment: string; priority: 'LOW' | 'MEDIUM' | 'HIGH' };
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

    render(<ManagerMocksTestProviders><ManagerMaintenanceRequestsMain /></ManagerMocksTestProviders>);
    await waitFor(() => expect(screen.getByText('Treadmill wire broken')).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: 'Log Issue' }));
    await user.type(screen.getByLabelText('Issue Title'), 'Cable Machine Snapped');
    await user.type(screen.getByLabelText('Equipment / Area'), 'Cable Tower 2');
    const submitButtons = screen.getAllByRole('button', { name: 'Log Issue' });
    await user.click(submitButtons[submitButtons.length - 1]!);

    expect(await screen.findByText('Equipment identifier not found in branch')).toBeInTheDocument();
    expect(screen.getByTestId('manager_maintenance-log-issue-modal-root-error')).toBeInTheDocument();

    const retrySubmitButtons = screen.getAllByRole('button', { name: 'Log Issue' });
    await user.click(retrySubmitButtons[retrySubmitButtons.length - 1]!);

    await waitFor(() => {
      expect(screen.queryByTestId('manager_maintenance-managermaintenancelogissuemodal-dialog')).not.toBeInTheDocument();
      expect(screen.getByText('Cable Machine Snapped')).toBeInTheDocument();
    });
    expect(capturedKeys).toHaveLength(2);
    expect(capturedKeys[0]).toBeTruthy();
    expect(capturedKeys[0]).toBe(capturedKeys[1]);
  });
});
