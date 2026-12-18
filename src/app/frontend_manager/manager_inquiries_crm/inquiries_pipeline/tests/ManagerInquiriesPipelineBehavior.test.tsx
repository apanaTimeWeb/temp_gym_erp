// RESPONSIBILITY: Renders or orchestrates the owning Manager feature UI; API transport and business rules remain in module-owned hooks/services.
import { MANAGER_INQUIRIES_PIPELINE_API } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/config/manager_inquiries_pipeline.url_config';
import { render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, it, expect, beforeAll, beforeEach, afterAll, afterEach } from 'vitest';

import { MANAGER_HTTP_STATUS } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureHttpStatus';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
import { ManagerInquiriesPipelineApi } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/api/manager_inquiries_pipeline.api';
import { useManagerInquiriesPipelineUiStore } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/state/useManagerInquiriesPipelineUiStore';
import ManagerInquiriesPipelineMain from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/components/ManagerInquiriesPipelineMain';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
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
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('Manager Inquiries user-visible behavior', () => {
  it('renders the real feature UI against module MSW handlers', async () => {
    render(<ManagerMocksTestProviders><ManagerInquiriesPipelineMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('Inquiries')).toBeInTheDocument();
  });

  it('proves module MSW supplies non-placeholder API data', async () => {
    const response = await ManagerInquiriesPipelineApi.fetchInquiries({ page: '1', limit: '10' });
    expect(response.success).toBe(true);
    expect(response.data?.inquiries?.length ?? 0).toBeGreaterThan(0);
  });

  it('renders the module empty state from an MSW empty response', async () => {
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_INQUIRIES_PIPELINE_API.BASE), () => HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Empty result', data: { inquiries : [], total: 0 } }))
    );
    render(<ManagerMocksTestProviders><ManagerInquiriesPipelineMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('No inquiries yet. Add your first inquiry!')).toBeInTheDocument();
  });

  it('renders a user-facing error state when the module API fails', async () => {
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_INQUIRIES_PIPELINE_API.BASE), () => HttpResponse.json({ success: false, requestId: crypto.randomUUID(), statusCode: MANAGER_HTTP_STATUS.SERVER_ERROR, errorCode: 'INTERNAL_ERROR', message: 'Simulated failure', data: null }, { status: MANAGER_HTTP_STATUS.SERVER_ERROR }))
    );
    render(<ManagerMocksTestProviders><ManagerInquiriesPipelineMain /></ManagerMocksTestProviders>);
    const errorText = await screen.findByText(/Simulated failure|Unable to load/i);
    expect(errorText).toBeInTheDocument();
  });

  it('proves the real inquiry search input changes the rendered dataset', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    render(<ManagerMocksTestProviders><ManagerInquiriesPipelineMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('Rahul Sharma')).toBeInTheDocument();
    const search = await screen.findByPlaceholderText('Search name or phone...');
    await user.clear(search);
    await user.type(search, 'ZZZ-No-Such-Inquiry');
    expect(await screen.findByText(/No inquiries match the filter|No inquiries yet/i)).toBeInTheDocument();
  }, 15000);

  it('creates an inquiry via modal with an Idempotency-Key header and opens masked details drawer', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    let capturedKey: string | null = null;
    managerMswServer.use(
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

    render(<ManagerMocksTestProviders><ManagerInquiriesPipelineMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('Rahul Sharma')).toBeInTheDocument();
    await user.click(screen.getByTestId('manager_inquiries-manager-inquiries-toolbar-add'));
    await user.type(screen.getByTestId('manager_inquiries-inquiries-managerinquiriesmodal-input-edit-inquiry-0'), 'Ananya Mehta');
    await user.type(screen.getByTestId('manager_inquiries-inquiries-managerinquiriesmodal-input-edit-inquiry-1'), '9876501234');
    await user.click(screen.getByRole('combobox', { name: /Interest \(Plan\)/i }));
    await user.click(await screen.findByRole('option', { name: 'Other' }));
    await user.click(screen.getByTestId('manager_inquiries-manager-inquiries-modal-button-submit'));

    await waitFor(() => {
      expect(capturedKey).toBeTruthy();
      expect(screen.queryByTestId('manager_inquiries-managerinquiriesmodal-form-1')).not.toBeInTheDocument();
    });

    await user.click(screen.getAllByTestId(/^manager_inquiries-inquiries-managerinquiriestable-row-/)[0]!);
    expect(await screen.findByTestId('manager_inquiries-lead-details-drawer')).toBeInTheDocument();
    expect(screen.getByTestId('manager_inquiries-lead-details-button-convert')).toBeInTheDocument();
  }, 15000);

  it('renders independent KPI error state and recovers via retry while list stays usable', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    let statsFailing = true;
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_INQUIRIES_PIPELINE_API.STATS), () => {
        if (statsFailing) {
          return HttpResponse.json(
            { success: false, requestId: crypto.randomUUID(), statusCode: MANAGER_HTTP_STATUS.SERVER_ERROR, errorCode: 'STATS_FAIL', message: 'Stats temporarily unavailable', data: null },
            { status: MANAGER_HTTP_STATUS.SERVER_ERROR },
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

    render(<ManagerMocksTestProviders><ManagerInquiriesPipelineMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('Rahul Sharma')).toBeInTheDocument();
    expect(await screen.findByTestId('manager_inquiries-kpis-error')).toBeInTheDocument();

    statsFailing = false;
    await user.click(screen.getByTestId('manager_inquiries-kpis-retry'));
    expect(await screen.findByText('42')).toBeInTheDocument();
  }, 15000);

  it('maps backend 400 validationErrors to modal fields and reuses the same Idempotency-Key on retry', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    const capturedKeys: (string | null)[] = [];
    let attempt = 0;
    managerMswServer.use(
      http.post(ManagerInfrastructureMockApiUrl(MANAGER_INQUIRIES_PIPELINE_API.BASE), async ({ request }) => {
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
              validationErrors: [{ field: 'phone', message: 'Phone already has an active inquiry' }],
              data: null,
            },
            { status: 400 },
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

    render(<ManagerMocksTestProviders><ManagerInquiriesPipelineMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('Rahul Sharma')).toBeInTheDocument();
    await user.click(screen.getByTestId('manager_inquiries-manager-inquiries-toolbar-add'));
    await user.type(screen.getByTestId('manager_inquiries-inquiries-managerinquiriesmodal-input-edit-inquiry-0'), 'Kabir Rao');
    await user.type(screen.getByTestId('manager_inquiries-inquiries-managerinquiriesmodal-input-edit-inquiry-1'), '9876543211');
    await user.click(screen.getByRole('combobox', { name: /Interest \(Plan\)/i }));
    await user.click(await screen.findByRole('option', { name: 'Other' }));
    await user.click(screen.getByTestId('manager_inquiries-manager-inquiries-modal-button-submit'));

    expect(await screen.findByText('Phone already has an active inquiry')).toBeInTheDocument();
    await user.click(screen.getByTestId('manager_inquiries-manager-inquiries-modal-button-submit'));

    await waitFor(() => {
      expect(screen.queryByTestId('manager_inquiries-managerinquiriesmodal-form-1')).not.toBeInTheDocument();
    });
    expect(capturedKeys.length).toBe(2);
    expect(capturedKeys[0]).toBeTruthy();
    expect(capturedKeys[0]).toBe(capturedKeys[1]);
  }, 15000);

  it('shows inline custom date range error and lets Clear Filters reset filtered empty state', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    render(<ManagerMocksTestProviders><ManagerInquiriesPipelineMain /></ManagerMocksTestProviders>);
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

});
