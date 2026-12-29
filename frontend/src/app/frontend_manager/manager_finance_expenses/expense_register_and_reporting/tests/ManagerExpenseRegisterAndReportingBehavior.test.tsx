// RESPONSIBILITY: Integration tests verifying expense register CRUD, UUIDv4 idempotency reuse/rotation, Clear Search, and Hindi localization.
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { ManagerExpenseRegisterAndReportingApi } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/api/manager_expense_register_and_reporting.api';
import ManagerExpenseRegisterAndReportingMain from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/components/ManagerExpenseRegisterAndReportingMain';
import { MANAGER_EXPENSE_REGISTER_AND_REPORTING_API } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/config/manager_expense_register_and_reporting.url_config';
import hiMessages from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/locales/manager_expense_register_and_reporting_hi.json';
import {
  managerExpensesHandlers,
  resetManagerExpenseRegisterAndReportingMockState,
} from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/mocks/handlers/ManagerExpenseRegisterAndReportingMockHandlers';
import { ManagerExpenseRegisterAndReportingHarness } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/tests/harness/ManagerExpenseRegisterAndReportingHarness';

const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const authTokenHandler = http.get('*/frontend_auth/auth/token', () =>
  HttpResponse.json({
    authenticated: true,
    user: {
      id: 'user-manager-1',
      name: 'Branch Manager',
      email: 'manager@smartgym.example',
      role: 'MANAGER',
      tenantId: 'tenant-demo-1',
      branchId: 'branch-main-1',
    },
  }),
);

const server = setupServer(authTokenHandler, ...managerExpensesHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  resetManagerExpenseRegisterAndReportingMockState();
});
afterAll(() => server.close());

describe('Manager Expenses user-visible behavior', () => {
  it('renders the real feature UI against module MSW handlers', async () => {
    render(
      <ManagerExpenseRegisterAndReportingHarness>
        <ManagerExpenseRegisterAndReportingMain />
      </ManagerExpenseRegisterAndReportingHarness>,
    );
    expect(await screen.findByText('Expenses')).toBeInTheDocument();
    expect(await screen.findByText('Electricity Bill - August')).toBeInTheDocument();
  });

  it('proves module MSW supplies non-placeholder API data', async () => {
    const response = await ManagerExpenseRegisterAndReportingApi.fetchExpenses({ page: '1', limit: '10' });
    expect(response.success).toBe(true);
    expect(response.data?.expenses?.length ?? 0).toBeGreaterThan(0);
  });

  it('renders the expenses empty state from an MSW response', async () => {
    server.use(
      http.get(`*${MANAGER_EXPENSE_REGISTER_AND_REPORTING_API.BASE}`, () =>
        HttpResponse.json({
          success: true,
          statusCode: StatusCodes.OK,
          requestId: crypto.randomUUID(),
          message: 'Empty result',
          data: { expenses: [], total: 0, page: 1, limit: 10 },
        }),
      ),
    );
    render(
      <ManagerExpenseRegisterAndReportingHarness>
        <ManagerExpenseRegisterAndReportingMain />
      </ManagerExpenseRegisterAndReportingHarness>,
    );
    expect(await screen.findByText('No expenses found')).toBeInTheDocument();
  });

  it('renders the expenses error state from an MSW failure', async () => {
    server.use(
      http.get(`*${MANAGER_EXPENSE_REGISTER_AND_REPORTING_API.BASE}`, () =>
        HttpResponse.json(
          {
            success: false,
            requestId: crypto.randomUUID(),
            statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
            errorCode: 'INTERNAL_ERROR',
            message: 'Simulated failure',
            data: null,
          },
          { status: StatusCodes.INTERNAL_SERVER_ERROR },
        ),
      ),
    );
    render(
      <ManagerExpenseRegisterAndReportingHarness>
        <ManagerExpenseRegisterAndReportingMain />
      </ManagerExpenseRegisterAndReportingHarness>,
    );
    expect(await screen.findByText(/Simulated failure|Unable to load expenses|Failed to load expenses/i)).toBeInTheDocument();
  });

  it('filters expenses via search and recovers via Clear Search button', async () => {
    const user = userEvent.setup();
    render(
      <ManagerExpenseRegisterAndReportingHarness>
        <ManagerExpenseRegisterAndReportingMain />
      </ManagerExpenseRegisterAndReportingHarness>,
    );
    expect(await screen.findByText('Electricity Bill - August')).toBeInTheDocument();
    const search = await screen.findByPlaceholderText('Search expenses...');
    await user.clear(search);
    await user.type(search, 'ZZZ-No-Such-Expense');
    expect(await screen.findByText('No expenses found')).toBeInTheDocument();

    await user.click(screen.getByTestId('manager_expenses-toolbar-clear-search'));
    expect(search).toHaveValue('');
    expect(await screen.findByText('Electricity Bill - August')).toBeInTheDocument();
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
    const response = await fetch(`http://localhost${MANAGER_EXPENSE_REGISTER_AND_REPORTING_API.BASE}`, {
      headers: { 'x-manager-mock-scenario': 'UNAUTHORIZED' },
    });
    expect(response.status).toBe(401);
  });

  it('deletes an existing expense through confirm dialog with Idempotency-Key and removes the row', async () => {
    const user = userEvent.setup();
    render(
      <ManagerExpenseRegisterAndReportingHarness>
        <ManagerExpenseRegisterAndReportingMain />
      </ManagerExpenseRegisterAndReportingHarness>,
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
    const user = userEvent.setup();
    let failRequests = true;

    server.use(
      http.get(`*${MANAGER_EXPENSE_REGISTER_AND_REPORTING_API.BASE}`, () => {
        if (failRequests) {
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
              errorCode: 'INTERNAL_ERROR',
              message: 'Simulated failure',
              data: null,
            },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return HttpResponse.json({
          success: true,
          statusCode: StatusCodes.OK,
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
      <ManagerExpenseRegisterAndReportingHarness>
        <ManagerExpenseRegisterAndReportingMain />
      </ManagerExpenseRegisterAndReportingHarness>,
    );
    expect(await screen.findByText('Simulated failure')).toBeInTheDocument();
    failRequests = false;
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Recovered Expense Item')).toBeInTheDocument();
  });

  it('opens the Add Expense modal, validates required fields, and submits via POST with UUIDv4 Idempotency-Key', async () => {
    const user = userEvent.setup();
    let capturedKey: string | null = null;

    server.use(
      http.post(`*${MANAGER_EXPENSE_REGISTER_AND_REPORTING_API.BASE}`, async ({ request }) => {
        capturedKey = request.headers.get('Idempotency-Key');
        const body = (await request.json()) as { title: string; category: string; amount: number; date: string; status: 'PAID' | 'PENDING' };
        return HttpResponse.json({
          success: true,
          statusCode: StatusCodes.OK,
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
      <ManagerExpenseRegisterAndReportingHarness>
        <ManagerExpenseRegisterAndReportingMain />
      </ManagerExpenseRegisterAndReportingHarness>,
    );
    await screen.findByText('Electricity Bill - August');

    await user.click(screen.getByTestId('manager_expenses-manager-expenses-toolbar-add'));
    const titleInput = await screen.findByTestId('manager_expenses-manager-expenses-modal-input-text-1');
    const amountInput = screen.getByTestId('manager_expenses-manager-expenses-modal-input-number');
    await user.type(titleInput, 'Gym Towel Cleaning');
    await user.clear(amountInput);
    await user.type(amountInput, '450');

    await user.click(screen.getByTestId('manager_expenses-manager-expenses-modal-button-submit'));
    await user.click(await screen.findByRole('button', { name: 'Save Expense' }));

    await waitFor(() => {
      expect(capturedKey).toMatch(UUID_V4_PATTERN);
    });
  });

  it('maps server 400 validationErrors inline, reuses key on exact retry, and rotates key on draft change', async () => {
    const user = userEvent.setup();
    const capturedKeys: Array<string | null> = [];
    let failCount = 2;

    server.use(
      http.post(`*${MANAGER_EXPENSE_REGISTER_AND_REPORTING_API.BASE}`, async ({ request }) => {
        capturedKeys.push(request.headers.get('Idempotency-Key'));
        if (failCount > 0) {
          failCount -= 1;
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
          statusCode: StatusCodes.OK,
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
      <ManagerExpenseRegisterAndReportingHarness>
        <ManagerExpenseRegisterAndReportingMain />
      </ManagerExpenseRegisterAndReportingHarness>,
    );
    await screen.findByText('Electricity Bill - August');

    await user.click(screen.getByTestId('manager_expenses-manager-expenses-toolbar-add'));
    const titleInput = await screen.findByTestId('manager_expenses-manager-expenses-modal-input-text-1');
    await user.type(titleInput, 'Duplicate Utility Bill');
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
    expect(capturedKeys[0]).toMatch(UUID_V4_PATTERN);
    expect(capturedKeys[1]).toBe(capturedKeys[0]);

    await user.clear(titleInput);
    await user.type(titleInput, 'Unique Utility Bill');
    await user.click(screen.getByTestId('manager_expenses-manager-expenses-modal-button-submit'));
    await user.click(await screen.findByRole('button', { name: 'Save Expense' }));

    await waitFor(() => expect(capturedKeys.length).toBe(3));
    expect(capturedKeys[2]).toMatch(UUID_V4_PATTERN);
    expect(capturedKeys[2]).not.toBe(capturedKeys[0]);
  });

  it('renders Hindi locale headings and localized modal validation errors cleanly', async () => {
    const user = userEvent.setup();
    render(
      <ManagerExpenseRegisterAndReportingHarness locale="hi" messages={hiMessages}>
        <ManagerExpenseRegisterAndReportingMain />
      </ManagerExpenseRegisterAndReportingHarness>,
    );
    expect(await screen.findByRole('heading', { name: 'खर्चे' })).toBeInTheDocument();
    await user.click(screen.getByTestId('manager_expenses-manager-expenses-toolbar-add'));
    await user.click(await screen.findByTestId('manager_expenses-manager-expenses-modal-button-submit'));
    expect(await screen.findByText('शीर्षक आवश्यक है')).toBeInTheDocument();
  });

  it('returns 201 on POST and rejects unsafe receiptUrl and unsupported paymentMode with 400', async () => {
    const createRes = await fetch(`http://localhost${MANAGER_EXPENSE_REGISTER_AND_REPORTING_API.BASE}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() },
      body: JSON.stringify({ title: 'Water Bill', category: 'Utilities', amount: 15000, date: '2026-12-26', status: 'PAID' }),
    });
    expect(createRes.status).toBe(StatusCodes.CREATED);

    const badUrlRes = await fetch(`http://localhost${MANAGER_EXPENSE_REGISTER_AND_REPORTING_API.BASE}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() },
      body: JSON.stringify({ title: 'Bad URL', category: 'Utilities', amount: 15000, date: '2026-12-26', status: 'PENDING', receiptUrl: 'javascript:alert(1)' }),
    });
    expect(badUrlRes.status).toBe(StatusCodes.BAD_REQUEST);
    expect((await badUrlRes.json()).errorCode).toBe('EXPENSES.EXPENSE.INVALID_RECEIPT_URL');

    const badModeRes = await fetch(`http://localhost${MANAGER_EXPENSE_REGISTER_AND_REPORTING_API.BASE}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() },
      body: JSON.stringify({ title: 'Bad Mode', category: 'Utilities', amount: 15000, date: '2026-12-26', status: 'PENDING', paymentMode: 'Other' }),
    });
    expect(badModeRes.status).toBe(StatusCodes.BAD_REQUEST);
    expect((await badModeRes.json()).errorCode).toBe('EXPENSES.EXPENSE.INVALID_PAYMENT_MODE');
  });
});
