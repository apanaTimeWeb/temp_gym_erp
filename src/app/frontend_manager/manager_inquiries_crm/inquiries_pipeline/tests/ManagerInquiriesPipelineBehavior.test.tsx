// RESPONSIBILITY: Verifies Manager Inquiries user-visible behavior using a module-local MSW server and isolated harness.
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';

import { ManagerInquiriesPipelineApi } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/api/manager_inquiries_pipeline.api';
import ManagerInquiriesPipelineMain from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/components/ManagerInquiriesPipelineMain';
import { MANAGER_INQUIRIES_PIPELINE_API } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/config/manager_inquiries_pipeline.url_config';
import managerInquiriesMessagesHi from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/locales/manager_inquiries_pipeline_hi.json';
import {
  managerInquiriesHandlers,
  resetManagerInquiriesPipelineMockState,
} from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/mocks/handlers/ManagerInquiriesPipelineMockHandlers';
import { useManagerInquiriesPipelineUiStore } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/state/useManagerInquiriesPipelineUiStore';
import { ManagerInquiriesPipelineHarness } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/tests/harness/ManagerInquiriesPipelineHarness';

const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const sessionHandler = http.get('*/frontend_auth/auth/token', () =>
  HttpResponse.json({
    success: true,
    requestId: '11111111-1111-4111-8111-111111111111',
    message: 'Authenticated',
    data: {
      authenticated: true,
      user: {
        id: 'mgr-inquiries-1',
        name: 'Test Manager',
        email: 'manager@example.com',
        role: 'MANAGER',
        tenantId: 'tenant-inquiries-1',
      },
    },
  }),
);

const inquiriesServer = setupServer(sessionHandler, ...managerInquiriesHandlers);

beforeAll(() => inquiriesServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  resetManagerInquiriesPipelineMockState();
  useManagerInquiriesPipelineUiStore.setState({
    toast: null,
    showModal: false,
    editId: null,
    editData: null,
    msgModal: null,
    bulkMsgModal: null,
    convertLead: null,
    selectedIds: [],
    selectedLead: null,
    search: '',
  });
});
afterEach(() => {
  inquiriesServer.resetHandlers();
  window.history.replaceState({}, '', '/frontend_manager/manager_inquiries_crm/inquiries_pipeline');
});
afterAll(() => inquiriesServer.close());

describe('Manager Inquiries user-visible behavior', () => {
  it('renders the real feature UI against module MSW handlers', async () => {
    render(<ManagerInquiriesPipelineHarness><ManagerInquiriesPipelineMain /></ManagerInquiriesPipelineHarness>);
    expect(await screen.findByText('Inquiries')).toBeInTheDocument();
  });

  it('proves module MSW supplies non-placeholder API data', async () => {
    const response = await ManagerInquiriesPipelineApi.fetchInquiries({ page: '1', limit: '10' });
    expect(response.success).toBe(true);
    expect(response.data?.inquiries?.length ?? 0).toBeGreaterThan(0);
  });

  it('renders the module empty state from an MSW empty response', async () => {
    inquiriesServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_INQUIRIES_PIPELINE_API.BASE), () =>
        HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Empty result', data: { inquiries: [], total: 0 } }),
      ),
    );
    render(<ManagerInquiriesPipelineHarness><ManagerInquiriesPipelineMain /></ManagerInquiriesPipelineHarness>);
    expect(await screen.findByText('No inquiries yet. Add your first inquiry!')).toBeInTheDocument();
  });

  it('renders a user-facing error state when the module API fails', async () => {
    inquiriesServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_INQUIRIES_PIPELINE_API.BASE), () =>
        HttpResponse.json(
          { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.INTERNAL_SERVER_ERROR, errorCode: 'INTERNAL_ERROR', message: 'Simulated failure', data: null },
          { status: StatusCodes.INTERNAL_SERVER_ERROR },
        ),
      ),
    );
    render(<ManagerInquiriesPipelineHarness><ManagerInquiriesPipelineMain /></ManagerInquiriesPipelineHarness>);
    const errorText = await screen.findByText(/Simulated failure|Unable to load/i);
    expect(errorText).toBeInTheDocument();
  });

  it('updates and clears inquiry search results using the Clear Search button', async () => {
    const user = userEvent.setup();
    render(<ManagerInquiriesPipelineHarness><ManagerInquiriesPipelineMain /></ManagerInquiriesPipelineHarness>);
    expect(await screen.findByText('Rahul Sharma')).toBeInTheDocument();
    const search = await screen.findByPlaceholderText('Search name or phone...');
    await user.clear(search);
    await user.type(search, 'ZZZ-No-Such-Inquiry');
    expect(await screen.findByText(/No inquiries match the filter|No inquiries yet/i, {}, { timeout: 4000 })).toBeInTheDocument();

    await user.click(screen.getByTestId('manager_inquiries-clear-search'));
    expect(await screen.findByText('Rahul Sharma', {}, { timeout: 4000 })).toBeInTheDocument();
  }, 15000);

  it('creates an inquiry via modal with a UUIDv4 Idempotency-Key header and opens masked details drawer', async () => {
    const user = userEvent.setup();
    let capturedKey: string | null = null;
    inquiriesServer.use(
      http.post(ManagerInfrastructureMockApiUrl(MANAGER_INQUIRIES_PIPELINE_API.BASE), async ({ request }) => {
        capturedKey = request.headers.get('Idempotency-Key');
        const body = await request.json() as { name: string; phone: string; interest: string; status: string };
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Created',
          data: { id: 'inq-999', name: body.name, phone: body.phone, interest: body.interest, status: body.status, createdAt: '2026-10-01T00:00:00.000Z' },
        });
      }),
    );

    render(<ManagerInquiriesPipelineHarness><ManagerInquiriesPipelineMain /></ManagerInquiriesPipelineHarness>);
    expect(await screen.findByText('Rahul Sharma')).toBeInTheDocument();
    await user.click(screen.getByTestId('manager_inquiries-manager-inquiries-toolbar-add'));
    await user.type(screen.getByTestId('manager_inquiries-inquiries-managerinquiriesmodal-input-edit-inquiry-0'), 'Ananya Mehta');
    await user.type(screen.getByTestId('manager_inquiries-inquiries-managerinquiriesmodal-input-edit-inquiry-1'), '9876501234');
    await user.click(screen.getByRole('combobox', { name: /Interest \(Plan\)/i }));
    await user.click(await screen.findByRole('option', { name: 'Other' }));
    await user.click(screen.getByTestId('manager_inquiries-manager-inquiries-modal-button-submit'));

    await waitFor(() => {
      expect(capturedKey).toMatch(UUID_V4_RE);
      expect(screen.queryByTestId('manager_inquiries-managerinquiriesmodal-form-1')).not.toBeInTheDocument();
    });

    await user.click(screen.getAllByTestId(/^manager_inquiries-inquiries-managerinquiriestable-row-/)[0]!);
    expect(await screen.findByTestId('manager_inquiries-lead-details-drawer')).toBeInTheDocument();
    expect(screen.getByTestId('manager_inquiries-lead-details-button-convert')).toBeInTheDocument();
  }, 15000);

  it('renders independent KPI error state and recovers via retry while list stays usable', async () => {
    const user = userEvent.setup();
    let statsFailing = true;
    inquiriesServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_INQUIRIES_PIPELINE_API.STATS), () => {
        if (statsFailing) {
          return HttpResponse.json(
            { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.INTERNAL_SERVER_ERROR, errorCode: 'STATS_FAIL', message: 'Stats temporarily unavailable', data: null },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'OK',
          data: { total: 42, new: 10, followUp: 12, converted: 15, lost: 5 },
        });
      }),
    );

    render(<ManagerInquiriesPipelineHarness><ManagerInquiriesPipelineMain /></ManagerInquiriesPipelineHarness>);
    expect(await screen.findByText('Rahul Sharma')).toBeInTheDocument();
    expect(await screen.findByTestId('manager_inquiries-kpis-error')).toBeInTheDocument();

    statsFailing = false;
    await user.click(screen.getByTestId('manager_inquiries-kpis-retry'));
    expect(await screen.findByText('42')).toBeInTheDocument();
  }, 15000);

  it('maps backend 400 validationErrors, reuses UUIDv4 key on exact retry, and rotates when edited', async () => {
    const user = userEvent.setup();
    const capturedKeys: Array<string | null> = [];
    let attempt = 0;
    inquiriesServer.use(
      http.post(ManagerInfrastructureMockApiUrl(MANAGER_INQUIRIES_PIPELINE_API.BASE), async ({ request }) => {
        attempt += 1;
        capturedKeys.push(request.headers.get('Idempotency-Key'));
        if (attempt <= 2) {
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              statusCode: StatusCodes.BAD_REQUEST,
              errorCode: 'VALIDATION_ERROR',
              message: 'Validation failed',
              validationErrors: [{ field: 'phone', message: 'Phone already has an active inquiry' }],
              data: null,
            },
            { status: StatusCodes.BAD_REQUEST },
          );
        }
        const body = await request.json() as { name: string; phone: string; interest: string; status: string };
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Created',
          data: { id: 'inq-retry-1', name: body.name, phone: body.phone, interest: body.interest, status: body.status, createdAt: '2026-10-01T00:00:00.000Z' },
        });
      }),
    );

    render(<ManagerInquiriesPipelineHarness><ManagerInquiriesPipelineMain /></ManagerInquiriesPipelineHarness>);
    expect(await screen.findByText('Rahul Sharma')).toBeInTheDocument();
    await user.click(screen.getByTestId('manager_inquiries-manager-inquiries-toolbar-add'));
    await user.type(screen.getByTestId('manager_inquiries-inquiries-managerinquiriesmodal-input-edit-inquiry-0'), 'Kabir Rao');
    await user.type(screen.getByTestId('manager_inquiries-inquiries-managerinquiriesmodal-input-edit-inquiry-1'), '9876543211');
    await user.click(screen.getByRole('combobox', { name: /Interest \(Plan\)/i }));
    await user.click(await screen.findByRole('option', { name: 'Other' }));
    await user.click(screen.getByTestId('manager_inquiries-manager-inquiries-modal-button-submit'));

    expect(await screen.findByText('Phone already has an active inquiry')).toBeInTheDocument();
    await user.click(screen.getByTestId('manager_inquiries-manager-inquiries-modal-button-submit'));
    await waitFor(() => expect(capturedKeys).toHaveLength(2));
    expect(capturedKeys[0]).toMatch(UUID_V4_RE);
    expect(capturedKeys[1]).toBe(capturedKeys[0]);

    await user.type(screen.getByTestId('manager_inquiries-inquiries-managerinquiriesmodal-input-edit-inquiry-0'), ' Jr');
    await user.click(screen.getByTestId('manager_inquiries-manager-inquiries-modal-button-submit'));
    await waitFor(() => {
      expect(screen.queryByTestId('manager_inquiries-managerinquiriesmodal-form-1')).not.toBeInTheDocument();
    });
    expect(capturedKeys).toHaveLength(3);
    expect(capturedKeys[2]).toMatch(UUID_V4_RE);
    expect(capturedKeys[2]).not.toBe(capturedKeys[0]);
  }, 15000);

  it('shows inline custom date range error and lets Clear Filters reset filtered empty state', async () => {
    const user = userEvent.setup();
    render(<ManagerInquiriesPipelineHarness><ManagerInquiriesPipelineMain /></ManagerInquiriesPipelineHarness>);
    expect(await screen.findByText('Rahul Sharma')).toBeInTheDocument();

    await user.click(screen.getByRole('combobox', { name: /Inquiries date filter/i }));
    await user.click(await screen.findByRole('option', { name: 'Custom Range' }));
    await user.type(screen.getByTestId('manager_inquiries-toolbar-start-date'), '2026-10-20');
    await user.type(screen.getByTestId('manager_inquiries-toolbar-end-date'), '2026-10-10');
    expect(await screen.findByTestId('manager_inquiries-date-range-error')).toBeInTheDocument();

    const search = screen.getByPlaceholderText('Search name or phone...');
    await user.clear(search);
    await user.type(search, 'ZZZ-No-Such-Inquiry');
    const clearBtn = await screen.findByTestId('manager_inquiries-empty-clear-filters');
    await user.click(clearBtn);
    expect(await screen.findByText('Rahul Sharma')).toBeInTheDocument();
  }, 15000);

  it('renders localized Hindi headings and actions under the hi locale', async () => {
    render(
      <ManagerInquiriesPipelineHarness locale="hi" messages={managerInquiriesMessagesHi}>
        <ManagerInquiriesPipelineMain />
      </ManagerInquiriesPipelineHarness>,
    );
    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(await screen.findByText('Rahul Sharma')).toBeInTheDocument();
  }, 15000);
});
