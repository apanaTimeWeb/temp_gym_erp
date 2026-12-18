// RESPONSIBILITY: Renders or orchestrates the owning Manager feature UI; API transport and business rules remain in module-owned hooks/services.
import { MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_API } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/config/manager_finance_payments_and_summary.url_config';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { StatusCodes } from 'http-status-codes';
import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';

import { MANAGER_HTTP_STATUS } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureHttpStatus';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';



import { ManagerFinancePaymentsAndSummaryApi } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/api/manager_finance_payments_and_summary.api';
import ManagerFinancePaymentsAndSummaryMain from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/components/ManagerFinancePaymentsAndSummaryMain';


beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('Manager Finance user-visible behavior', () => {
  it('renders the real feature UI against module MSW handlers', async () => {
    render(<ManagerMocksTestProviders><ManagerFinancePaymentsAndSummaryMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('Branch Finance')).toBeInTheDocument();
  });

  it('proves module MSW supplies non-placeholder API data', async () => {
    const response = await ManagerFinancePaymentsAndSummaryApi.fetchPayments({ page: '1', limit: '10' });
    expect(response.success).toBe(true);
    expect(response.data?.payments?.length ?? 0).toBeGreaterThan(0);
  });

  it.each(['csv', 'pdf'] as const)('sends the documented %s export format through the API client and MSW handler', async (format) => {
    const response = await ManagerFinancePaymentsAndSummaryApi.exportPaymentsReport(format);
    expect(response.success).toBe(true);
    const exportUrl = response.data?.url;
    if (format === 'pdf') {
      expect(exportUrl).toMatch(/^data:application\/pdf;base64,/);
      expect(atob(exportUrl?.split(',')[1] ?? '').startsWith('%PDF-1.4')).toBe(true);
    } else {
      expect(exportUrl).toMatch(/^data:text\/csv;charset=utf-8,/);
      expect(decodeURIComponent(exportUrl?.split(',')[1] ?? '')).toMatch(/^date,member,amount/);
    }
  });

  it('renders the module empty state from an MSW empty response', async () => {
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_API.PAYMENTS_BASE), () => HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Empty result', data: { payments : [], total: 0 } }))
    );
    render(<ManagerMocksTestProviders><ManagerFinancePaymentsAndSummaryMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('No payments found')).toBeInTheDocument();
  });

  it('renders a user-facing error state when the module API fails', async () => {
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_API.PAYMENTS_BASE), () => HttpResponse.json({ success: false, requestId: crypto.randomUUID(), statusCode: MANAGER_HTTP_STATUS.SERVER_ERROR, errorCode: 'INTERNAL_ERROR', message: 'Simulated failure', data: null }, { status: MANAGER_HTTP_STATUS.SERVER_ERROR }))
    );
    render(<ManagerMocksTestProviders><ManagerFinancePaymentsAndSummaryMain /></ManagerMocksTestProviders>);
    const errorText = await screen.findByText(/Simulated failure|Unable to complete|Failed to load/i);
    expect(errorText).toBeInTheDocument();
  });



  it('updates the visible payment results from the search field', async () => {
    const user = userEvent.setup();
    render(<ManagerMocksTestProviders><ManagerFinancePaymentsAndSummaryMain /></ManagerMocksTestProviders>);
    const input = await screen.findByPlaceholderText('Search payments...');
    await user.type(input, 'Aarav');
    await waitFor(() => {
      expect(screen.getByText('Aarav Patel')).toBeInTheDocument();
      expect(screen.queryByText('Priya Sharma')).not.toBeInTheDocument();
    }, { timeout: 4000 });
  });

  it('updates the mock finance summary after an idempotent payment creation', async () => {
    const before = await ManagerFinancePaymentsAndSummaryApi.fetchFinanceSummary();
    const payload = { amount: 100, method: 'UPI' as const, invoiceNumber: 'RBG05-IDEMPOTENT', memberId: 'rbg05-member', paidAt: '2026-10-01T10:00:00Z' };
    const first = await ManagerFinancePaymentsAndSummaryApi.createPayment(payload, 'rbg05-payment-same-intent');
    const retry = await ManagerFinancePaymentsAndSummaryApi.createPayment(payload, 'rbg05-payment-same-intent');
    const after = await ManagerFinancePaymentsAndSummaryApi.fetchFinanceSummary();
    expect(first.data?.id).toBe(retry.data?.id);
    expect(after.data?.totalPayments).toBe((before.data?.totalPayments ?? 0) + 1);
    expect(after.data?.totalRevenue).toBeGreaterThan(before.data?.totalRevenue ?? 0);
  });

  it('runs the declared mock unauthorized scenario through the payments handler', async () => {
    const response = await fetch(ManagerInfrastructureMockApiUrl(MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_API.PAYMENTS_BASE), { headers: { 'x-manager-mock-scenario': 'UNAUTHORIZED' } });
    expect(response.status).toBe(401);
  });

  it('submits a new payment from the modal with an Idempotency-Key header', async () => {
    const user = userEvent.setup();
    let capturedIdempotencyKey: string | null = null;
    managerMswServer.use(
      http.post(ManagerInfrastructureMockApiUrl(MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_API.PAYMENTS_BASE), async ({ request }) => {
        capturedIdempotencyKey = request.headers.get('Idempotency-Key');
        const body = await request.json() as Record<string, unknown>;
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Payment recorded',
          data: {
            id: 'pay-new-1',
            memberId: String(body.memberId ?? 'm1'),
            amount: 250000,
            method: 'UPI',
            status: 'PAID',
            invoiceNumber: 'INV-NEW-1',
            paidAt: '2026-05-01T10:00:00.000Z',
            gstAmount: 0,
            discountAmount: 0,
            taxableAmount: 250000,
          },
        });
      }),
    );

    render(<ManagerMocksTestProviders><ManagerFinancePaymentsAndSummaryMain /></ManagerMocksTestProviders>);
    await user.click(await screen.findByTestId('manager_finance-managerfinancecontent-button-record-payment'));
    await user.type(screen.getByTestId('manager_finance-managerfinancepaymentmodal-input-member-id'), 'mem-99');
    const amountInput = screen.getByTestId('manager_finance-managerfinancepaymentmodal-input-amount');
    await user.clear(amountInput);
    await user.type(amountInput, '2500');
    await user.click(screen.getByTestId('manager_finance-managerfinancepaymentmodal-button-submit'));

    await waitFor(() => {
      expect(capturedIdempotencyKey).toBeTruthy();
      expect(screen.queryByTestId('manager_finance-managerfinancepaymentmodal-dialog')).not.toBeInTheDocument();
    });
  });

  it('switches to Summary tab, renders live API defaulters with masked phones, and opens Collect Due prefill', async () => {
    const user = userEvent.setup();
    render(<ManagerMocksTestProviders><ManagerFinancePaymentsAndSummaryMain /></ManagerMocksTestProviders>);
    const summaryTab = await screen.findByRole('tab', { name: 'Summary' });
    await user.click(summaryTab);

    expect(await screen.findByTestId('manager_finance-defaulters-list')).toBeInTheDocument();
    expect(await screen.findByText('Karan Malhotra')).toBeInTheDocument();
    expect(screen.getByText('98****3210')).toBeInTheDocument();
    expect(screen.queryByText('+91 9876543210')).not.toBeInTheDocument();

    const collectButtons = screen.getAllByRole('button', { name: /Collect Due Payment/i });
    await user.click(collectButtons[0]);

    const dialog = await screen.findByTestId('manager_finance-managerfinancepaymentmodal-dialog');
    expect(dialog).toBeInTheDocument();
    expect((screen.getByTestId('manager_finance-managerfinancepaymentmodal-input-member-id') as HTMLInputElement).value).toBe('mem-102');
    expect((screen.getByTestId('manager_finance-managerfinancepaymentmodal-input-amount') as HTMLInputElement).value).toBe('5000');
  });

  it('surfaces real summary KPI errors instead of silent fallbacks and maps 400 validationErrors across retry idempotency', async () => {
    const user = userEvent.setup();
    const capturedKeys: Array<string | null> = [];
    let failPaymentFirst = true;

    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_API.SUMMARY), () =>
        HttpResponse.json(
          {
            success: false,
            requestId: crypto.randomUUID(),
            statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
            errorCode: 'SUMMARY_DOWN',
            message: 'Summary analytics offline',
            data: null,
          },
          { status: StatusCodes.INTERNAL_SERVER_ERROR },
        ),
      ),
      http.post(ManagerInfrastructureMockApiUrl(MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_API.PAYMENTS_BASE), async ({ request }) => {
        capturedKeys.push(request.headers.get('Idempotency-Key'));
        if (failPaymentFirst) {
          failPaymentFirst = false;
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              statusCode: StatusCodes.BAD_REQUEST,
              errorCode: 'VALIDATION_ERROR',
              message: 'Payment validation failed',
              data: null,
              validationErrors: [{ field: 'amount', message: 'Amount exceeds outstanding balance' }],
            },
            { status: StatusCodes.BAD_REQUEST },
          );
        }
        const body = await request.json() as Record<string, unknown>;
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Payment recorded',
          data: {
            id: 'pay-retry-1',
            memberId: String(body.memberId ?? 'mem-77'),
            amount: 120000,
            method: 'UPI',
            status: 'PAID',
            invoiceNumber: 'INV-RETRY-1',
            paidAt: '2026-05-01T10:00:00.000Z',
            gstAmount: 0,
            discountAmount: 0,
            taxableAmount: 120000,
          },
        });
      }),
    );

    render(<ManagerMocksTestProviders><ManagerFinancePaymentsAndSummaryMain /></ManagerMocksTestProviders>);
    expect(await screen.findByTestId('manager_finance-summary-kpis-error')).toHaveTextContent('Summary analytics offline');

    await user.click(await screen.findByTestId('manager_finance-managerfinancecontent-button-record-payment'));
    await user.type(screen.getByTestId('manager_finance-managerfinancepaymentmodal-input-member-id'), 'mem-77');
    const amountInput = screen.getByTestId('manager_finance-managerfinancepaymentmodal-input-amount');
    await user.clear(amountInput);
    await user.type(amountInput, '1200');

    const submitButton = screen.getByTestId('manager_finance-managerfinancepaymentmodal-button-submit');
    await user.click(submitButton);

    expect(await screen.findByText('Amount exceeds outstanding balance')).toBeInTheDocument();
    expect(await screen.findByTestId('manager_finance-payment-modal-root-error')).toHaveTextContent('Payment validation failed');

    await user.click(submitButton);
    await waitFor(() => expect(capturedKeys.length).toBe(2));
    expect(capturedKeys[0]).toBeTruthy();
    expect(capturedKeys[1]).toBe(capturedKeys[0]);
  });

});
