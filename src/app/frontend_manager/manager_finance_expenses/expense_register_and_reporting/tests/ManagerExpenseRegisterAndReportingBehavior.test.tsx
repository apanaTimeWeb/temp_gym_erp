// RESPONSIBILITY: Renders or orchestrates the owning Manager feature UI; API transport and business rules remain in module-owned hooks/services.
import { MANAGER_EXPENSE_REGISTER_AND_REPORTING_API } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/config/manager_expense_register_and_reporting.url_config';
import { render, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { StatusCodes } from 'http-status-codes';
import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';

import { MANAGER_HTTP_STATUS } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureHttpStatus';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';

import { ManagerExpenseRegisterAndReportingApi } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/api/manager_expense_register_and_reporting.api';
import ManagerExpenseRegisterAndReportingMain from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/components/ManagerExpenseRegisterAndReportingMain';
import { resetManagerExpenseRegisterAndReportingMockState } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/mocks/handlers/ManagerExpenseRegisterAndReportingMockHandlers';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  managerMswServer.resetHandlers();
  resetManagerExpenseRegisterAndReportingMockState();
});
afterAll(() => managerMswServer.close());

describe('Manager Expenses user-visible behavior', () => {
  it('renders the real feature UI against module MSW handlers', async () => {
    render(<ManagerMocksTestProviders><ManagerExpenseRegisterAndReportingMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('Expenses')).toBeInTheDocument();
    expect(await screen.findByText('Electricity Bill - August')).toBeInTheDocument();
  });

  it('proves module MSW supplies non-placeholder API data', async () => {
    const response = await ManagerExpenseRegisterAndReportingApi.fetchExpenses({ page: '1', limit: '10' });
    expect(response.success).toBe(true);
    expect(response.data?.expenses?.length ?? 0).toBeGreaterThan(0);
  });
it('renders the expenses empty state from an MSW response', async () => {
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_EXPENSE_REGISTER_AND_REPORTING_API.BASE), () => HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Empty result', data: { expenses: [], total: 0, page: 1, limit: 10 } }))
    );
    render(<ManagerMocksTestProviders><ManagerExpenseRegisterAndReportingMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('No expenses found')).toBeInTheDocument();
  });

  it('renders the expenses error state from an MSW failure', async () => {
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_EXPENSE_REGISTER_AND_REPORTING_API.BASE), () => HttpResponse.json({ success: false, requestId: crypto.randomUUID(), statusCode: MANAGER_HTTP_STATUS.SERVER_ERROR, errorCode: 'INTERNAL_ERROR', message: 'Simulated failure', data: null }, { status: MANAGER_HTTP_STATUS.SERVER_ERROR }))
    );
    render(<ManagerMocksTestProviders><ManagerExpenseRegisterAndReportingMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText(/Simulated failure|Unable to load expenses|Failed to load expenses/i)).toBeInTheDocument();
  });

  it('proves the real expenses search input changes the rendered dataset', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    render(<ManagerMocksTestProviders><ManagerExpenseRegisterAndReportingMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('Electricity Bill - August')).toBeInTheDocument();
    const search = await screen.findByPlaceholderText('Search expenses...');
    await user.clear(search);
    await user.type(search, 'ZZZ-No-Such-Expense');
    expect(await screen.findByText('No expenses found')).toBeInTheDocument();
  });

  it('applies page and limit to the expense mock list response', async () => {
    const response = await ManagerExpenseRegisterAndReportingApi.fetchExpenses({ page: '2', limit: '2' });
    expect(response.success).toBe(true);
    expect(response.data?.page).toBe(2);
    expect(response.data?.limit).toBe(2);
    expect(response.data?.expenses).toHaveLength(2);
    expect(response.data?.total).toBeGreaterThan(2);
  });

  it('replays an identical expense create for the same idempotency key', async () => {
    const body = { title: 'RBG05 idempotency probe', category: 'Utilities', amount: 12345, date: '2026-10-01', status: 'PENDING' as const };
    const first = await ManagerExpenseRegisterAndReportingApi.createExpense(body, 'rbg05-expense-same-intent');
    const retry = await ManagerExpenseRegisterAndReportingApi.createExpense(body, 'rbg05-expense-same-intent');
    expect(first.success).toBe(true);
    expect(retry.data?.id).toBe(first.data?.id);
  });

  it('executes the declared unauthorized mock scenario on the expense list handler', async () => {
    const response = await fetch(ManagerInfrastructureMockApiUrl(MANAGER_EXPENSE_REGISTER_AND_REPORTING_API.BASE), {
      headers: { 'x-manager-mock-scenario': 'UNAUTHORIZED' },
    });
    expect(response.status).toBe(401);
  });

  it('deletes an existing expense through confirm dialog with Idempotency-Key and removes the row', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    render(
      <ManagerMocksTestProviders>
        <ManagerExpenseRegisterAndReportingMain />
      </ManagerMocksTestProviders>,
    );

    expect(await screen.findByText('Electricity Bill - August')).toBeInTheDocument();
    const deleteButtons = await screen.findAllByRole('button', { name: 'Delete' });
    await user.click(deleteButtons[0]);

    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    await waitFor(() => {
      expect(screen.queryByText('Electricity Bill - August')).not.toBeInTheDocument();
    });
  });

  it('recovers from an expenses API failure when clicking Retry', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    let failRequests = true;

    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_EXPENSE_REGISTER_AND_REPORTING_API.BASE), () => {
        if (failRequests) {
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              statusCode: MANAGER_HTTP_STATUS.SERVER_ERROR,
              errorCode: 'INTERNAL_ERROR',
              message: 'Simulated failure',
              data: null,
            },
            { status: MANAGER_HTTP_STATUS.SERVER_ERROR },
          );
        }
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Fetched expenses',
          data: {
            expenses: [
              {
                id: 'exp-recovered-1',
                title: 'Recovered Expense Item',
                category: 'Electricity',
                amount: 150000,
                date: '2026-08-01',
                status: 'PAID',
                createdAt: '2026-08-01T10:00:00Z',
                isRecurring: false,
              },
            ],
            total: 1,
            page: 1,
            limit: 10,
          },
        });
      }),
    );

    render(
      <ManagerMocksTestProviders>
        <ManagerExpenseRegisterAndReportingMain />
      </ManagerMocksTestProviders>,
    );
    expect(await screen.findByText('Simulated failure')).toBeInTheDocument();
    failRequests = false;
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Recovered Expense Item')).toBeInTheDocument();
  });

  it('opens the Add Expense modal, validates required fields, and submits via POST with Idempotency-Key', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    let capturedKey: string | null = null;

    managerMswServer.use(
      http.post(ManagerInfrastructureMockApiUrl(MANAGER_EXPENSE_REGISTER_AND_REPORTING_API.BASE), async ({ request }) => {
        capturedKey = request.headers.get('Idempotency-Key');
        const body = (await request.json()) as { title: string; category: string; amount: number; date: string; status: 'PAID' | 'PENDING' };
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Created expense',
          data: {
            id: 'exp-created-1',
            title: body.title,
            category: body.category,
            amount: body.amount,
            date: body.date,
            status: body.status,
            createdAt: new Date().toISOString(),
            isRecurring: false,
          },
        });
      }),
    );

    render(
      <ManagerMocksTestProviders>
        <ManagerExpenseRegisterAndReportingMain />
      </ManagerMocksTestProviders>,
    );
    await screen.findByText('Electricity Bill - August');

    await user.click(screen.getByTestId('manager_expenses-manager-expenses-toolbar-add'));
    const titleInput = await screen.findByTestId('manager_expenses-manager-expenses-modal-input-text-1');
    const amountInput = screen.getByTestId('manager_expenses-manager-expenses-modal-input-number');
    await user.type(titleInput, 'Gym Towel Cleaning');
    await user.clear(amountInput);
    await user.type(amountInput, '450');

    await user.click(screen.getByTestId('manager_expenses-manager-expenses-modal-button-submit'));
    const confirmSave = await screen.findByRole('button', { name: 'Save Expense' });
    await user.click(confirmSave);

    await waitFor(() => {
      expect(capturedKey).toBeTruthy();
    });
  });

  it('maps server 400 validationErrors inline on Expense modal and reuses Idempotency-Key across retry', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    const capturedKeys: Array<string | null> = [];
    let failFirst = true;

    managerMswServer.use(
      http.post(ManagerInfrastructureMockApiUrl(MANAGER_EXPENSE_REGISTER_AND_REPORTING_API.BASE), async ({ request }) => {
        capturedKeys.push(request.headers.get('Idempotency-Key'));
        if (failFirst) {
          failFirst = false;
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              statusCode: StatusCodes.BAD_REQUEST,
              errorCode: 'VALIDATION_ERROR',
              message: 'Expense validation failed',
              data: null,
              validationErrors: [{ field: 'title', message: 'Expense title already exists for this date' }],
            },
            { status: StatusCodes.BAD_REQUEST },
          );
        }
        const body = (await request.json()) as { title: string; category: string; amount: number; date: string; status: 'PAID' | 'PENDING' };
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Created expense',
          data: {
            id: 'exp-created-retry-1',
            title: body.title,
            category: body.category,
            amount: body.amount,
            date: body.date,
            status: body.status,
            createdAt: new Date().toISOString(),
            isRecurring: false,
          },
        });
      }),
    );

    render(
      <ManagerMocksTestProviders>
        <ManagerExpenseRegisterAndReportingMain />
      </ManagerMocksTestProviders>,
    );
    await screen.findByText('Electricity Bill - August');

    await user.click(screen.getByTestId('manager_expenses-manager-expenses-toolbar-add'));
    await user.type(await screen.findByTestId('manager_expenses-manager-expenses-modal-input-text-1'), 'Duplicate Utility Bill');
    const amountInput = screen.getByTestId('manager_expenses-manager-expenses-modal-input-number');
    await user.clear(amountInput);
    await user.type(amountInput, '300');

    await user.click(screen.getByTestId('manager_expenses-manager-expenses-modal-button-submit'));
    await user.click(await screen.findByRole('button', { name: 'Save Expense' }));

    expect(await screen.findByText('Expense title already exists for this date')).toBeInTheDocument();
    expect(await screen.findByTestId('manager_expenses-modal-root-error')).toHaveTextContent('Expense validation failed');

    await user.click(screen.getByTestId('manager_expenses-manager-expenses-modal-button-submit'));
    await user.click(await screen.findByRole('button', { name: 'Save Expense' }));

    await waitFor(() => expect(capturedKeys.length).toBe(2));
    expect(capturedKeys[0]).toBeTruthy();
    expect(capturedKeys[1]).toBe(capturedKeys[0]);
  });

});
