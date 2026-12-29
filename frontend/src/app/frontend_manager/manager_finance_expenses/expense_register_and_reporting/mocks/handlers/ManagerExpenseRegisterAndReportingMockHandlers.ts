// RESPONSIBILITY: Module-isolated MSW handlers for expense_register_and_reporting with ApiResponse symmetry, StatusCodes, and Idempotency-Key replay.
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

import { MANAGER_EXPENSE_REGISTER_AND_REPORTING_API } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/config/manager_expense_register_and_reporting.url_config';
import { MANAGER_EXPENSE_REGISTER_AND_REPORTING_STATUS_VALUES } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/constants/manager_expense_register_and_reporting.constants';
import { getManagerExpenseMockStats, MOCK_EXPENSES_LIST } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/mocks/fixtures/ManagerExpenseRegisterAndReportingMockData';
import { MANAGEREXPENSESMANAGEMENT_MOCK_SCENARIOS } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/mocks/scenarios/ManagerExpenseRegisterAndReportingMockScenarios';
import type { Expense } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/types/manager_expense_register_and_reporting.types';

const CLIENT_ABORT_STATUS_CODE = 499;
let mockExpenses = [...MOCK_EXPENSES_LIST];
let mockExpenseIdCounter = 1000;
let retryScenarioAttempts = 0;
const idempotencyRecords = new Map<string, { fingerprint: string; response: Record<string, unknown> }>();

function buildExpenseMockApiUrl(path: string): string {
  return `*${path}`;
}

function scenarioResponse(request: Request, emptyPayload: unknown) {
  const scenario = request.headers.get('x-manager-mock-scenario') as keyof typeof MANAGEREXPENSESMANAGEMENT_MOCK_SCENARIOS | null;
  if (!scenario || scenario === 'ACTIVE') return null;
  if (!MANAGEREXPENSESMANAGEMENT_MOCK_SCENARIOS[scenario]) return null;
  if (scenario === 'RETRY' && retryScenarioAttempts++ > 0) return null;
  if (scenario === 'EMPTY') return HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Empty result', data: emptyPayload });
  if (scenario === 'INVALID') return HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Invalid scenario payload', data: { expenses: null, total: 'invalid', page: 1, limit: 10 } });
  const status =
    scenario === 'RETRY'
      ? StatusCodes.SERVICE_UNAVAILABLE
      : scenario === 'TIMEOUT'
        ? StatusCodes.GATEWAY_TIMEOUT
        : MANAGEREXPENSESMANAGEMENT_MOCK_SCENARIOS[scenario].status;
  return HttpResponse.json(
    {
      success: false,
      requestId: crypto.randomUUID(),
      statusCode: status || CLIENT_ABORT_STATUS_CODE,
      errorCode: 'MOCK_SCENARIO_FAILURE',
      message: `Mock scenario: ${scenario}`,
      data: null,
    },
    { status: status || CLIENT_ABORT_STATUS_CODE },
  );
}

function idempotencyReplay(request: Request, fingerprint: string) {
  const key = request.headers.get('Idempotency-Key');
  if (!key) {
    return {
      key: null,
      replay: HttpResponse.json(
        {
          success: false,
          message: 'Idempotency-Key is required',
          data: null,
          errorCode: 'IDEMPOTENCY_KEY_REQUIRED',
          statusCode: StatusCodes.BAD_REQUEST,
          requestId: crypto.randomUUID(),
        },
        { status: StatusCodes.BAD_REQUEST },
      ) as Response,
    };
  }
  const existing = idempotencyRecords.get(key);
  if (!existing) return { key, replay: null as Response | null };
  if (existing.fingerprint !== fingerprint) {
    return {
      key,
      replay: HttpResponse.json(
        {
          success: false,
          message: 'Idempotency key reused with a different request',
          data: null,
          errorCode: 'IDEMPOTENCY_CONFLICT',
          statusCode: StatusCodes.CONFLICT,
          requestId: crypto.randomUUID(),
        },
        { status: StatusCodes.CONFLICT },
      ),
    };
  }
  return { key, replay: HttpResponse.json(existing.response) };
}

function badExpenseRequest(errorCode: string, message: string) {
  return HttpResponse.json(
    { success: false, message, data: null, errorCode, statusCode: StatusCodes.BAD_REQUEST, requestId: crypto.randomUUID() },
    { status: StatusCodes.BAD_REQUEST },
  );
}

function validateExpenseMutationBody(body: Partial<Expense>, isCreate: boolean): Response | null {
  if (body.receiptUrl && !/^https?:\/\//i.test(body.receiptUrl.trim())) {
    return badExpenseRequest('EXPENSES.EXPENSE.INVALID_RECEIPT_URL', 'Receipt URL must use http:// or https://.');
  }
  if (body.paymentMode === 'Other') {
    return badExpenseRequest('EXPENSES.EXPENSE.INVALID_PAYMENT_MODE', 'Unsupported payment mode.');
  }
  if (body.amount !== undefined && (!Number.isInteger(body.amount) || body.amount < 1)) {
    return badExpenseRequest('VALIDATION_ERROR', 'Amount must be a positive integer in minor units.');
  }
  if (isCreate && (!body.title || body.title.trim().length < 2 || !body.category || !body.amount || !body.date)) {
    return badExpenseRequest('VALIDATION_ERROR', 'Title, category, amount, and date are required.');
  }
  return null;
}

function storeIdempotentResponse(key: string | null, fingerprint: string, response: Record<string, unknown>, status = 200) {
  if (key) idempotencyRecords.set(key, { fingerprint, response: { ...response, statusCode: status } });
}

/** Resets mutable mock state between tests. */
export function resetManagerExpenseRegisterAndReportingMockState(): void {
  mockExpenses = [...MOCK_EXPENSES_LIST];
  mockExpenseIdCounter = 1000;
  retryScenarioAttempts = 0;
  idempotencyRecords.clear();
}

export const managerExpensesHandlers = [
  http.get(buildExpenseMockApiUrl(MANAGER_EXPENSE_REGISTER_AND_REPORTING_API.BASE), ({ request }) => {
    const url = new URL(request.url);
    const status = url.searchParams.get('status');
    const search = url.searchParams.get('search')?.trim().toLowerCase();
    const parsedPage = Number(url.searchParams.get('page') || '1');
    const parsedLimit = Number(url.searchParams.get('limit') || '10');
    const page = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
    const limit = Number.isSafeInteger(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 1000) : 10;
    let filtered = [...mockExpenses];
    if (status && status !== 'ALL' && status !== 'all' && status !== MANAGER_EXPENSE_REGISTER_AND_REPORTING_STATUS_VALUES.ALL) {
      filtered = filtered.filter((expense) => expense.status === status);
    }
    if (search) {
      filtered = filtered.filter(
        (expense) => expense.title.toLowerCase().includes(search) || expense.category.toLowerCase().includes(search),
      );
    }
    const payload = { expenses: filtered.slice((page - 1) * limit, page * limit), total: filtered.length, page, limit };
    return (
      scenarioResponse(request, { expenses: [], total: 0, page, limit }) ??
      HttpResponse.json({ success: true, message: 'Fetched expenses', data: payload, requestId: crypto.randomUUID() })
    );
  }),
  http.get(buildExpenseMockApiUrl(MANAGER_EXPENSE_REGISTER_AND_REPORTING_API.STATS), () =>
    HttpResponse.json({
      success: true,
      message: 'Fetched stats',
      data: getManagerExpenseMockStats(mockExpenses),
      requestId: crypto.randomUUID(),
    }),
  ),
  http.get(buildExpenseMockApiUrl(MANAGER_EXPENSE_REGISTER_AND_REPORTING_API.GET_ONE(':id')), ({ params }) => {
    const expense = mockExpenses.find((item) => item.id === params.id);
    if (!expense) {
      return HttpResponse.json(
        {
          success: false,
          message: 'Not found',
          data: null,
          errorCode: 'NOT_FOUND',
          statusCode: StatusCodes.NOT_FOUND,
          requestId: crypto.randomUUID(),
        },
        { status: StatusCodes.NOT_FOUND },
      );
    }
    return HttpResponse.json({ success: true, message: 'Fetched expense', data: expense, requestId: crypto.randomUUID() });
  }),
  http.post(buildExpenseMockApiUrl(MANAGER_EXPENSE_REGISTER_AND_REPORTING_API.BASE), async ({ request }) => {
    let body: Partial<Expense>;
    try {
      body = (await request.json()) as Partial<Expense>;
    } catch {
      return badExpenseRequest('VALIDATION_ERROR', 'Request body must be valid JSON.');
    }
    const fingerprint = `POST:${new URL(request.url).pathname}:${JSON.stringify(body)}`;
    const { key, replay } = idempotencyReplay(request, fingerprint);
    if (replay) return replay;
    const validationError = validateExpenseMutationBody(body, true);
    if (validationError) return validationError;
    const newExpense = {
      ...body,
      id: `expense-mock-${mockExpenseIdCounter++}`,
      createdAt: new Date().toISOString(),
      isRecurring: body.isRecurring ?? false,
    } as Expense;
    mockExpenses = [newExpense, ...mockExpenses];
    const response = { success: true, statusCode: StatusCodes.CREATED, message: 'Created expense', data: structuredClone(newExpense), requestId: crypto.randomUUID() };
    storeIdempotentResponse(key, fingerprint, response, StatusCodes.CREATED);
    return HttpResponse.json(response, { status: StatusCodes.CREATED });
  }),
  http.patch(buildExpenseMockApiUrl(MANAGER_EXPENSE_REGISTER_AND_REPORTING_API.GET_ONE(':id')), async ({ request, params }) => {
    let body: Partial<Expense>;
    try {
      body = (await request.json()) as Partial<Expense>;
    } catch {
      return badExpenseRequest('VALIDATION_ERROR', 'Request body must be valid JSON.');
    }
    const fingerprint = `PATCH:${new URL(request.url).pathname}:${JSON.stringify(body)}`;
    const { key, replay } = idempotencyReplay(request, fingerprint);
    if (replay) return replay;
    if (Object.keys(body).length === 0) {
      return badExpenseRequest('EXPENSES.EXPENSE.EMPTY_UPDATE', 'At least one field must be provided.');
    }
    const validationError = validateExpenseMutationBody(body, false);
    if (validationError) return validationError;
    const idx = mockExpenses.findIndex((item) => item.id === params.id);
    if (idx === -1) {
      return HttpResponse.json(
        {
          success: false,
          requestId: crypto.randomUUID(),
          statusCode: StatusCodes.NOT_FOUND,
          data: null,
          errorCode: 'NOT_FOUND',
          message: 'Not found',
        },
        { status: StatusCodes.NOT_FOUND },
      );
    }
    mockExpenses[idx] = { ...mockExpenses[idx], ...body } as Expense;
    const response = { success: true, message: 'Updated expense', data: structuredClone(mockExpenses[idx]), requestId: crypto.randomUUID() };
    storeIdempotentResponse(key, fingerprint, response);
    return HttpResponse.json(response);
  }),
  http.delete(buildExpenseMockApiUrl(MANAGER_EXPENSE_REGISTER_AND_REPORTING_API.GET_ONE(':id')), ({ request, params }) => {
    const fingerprint = `DELETE:${new URL(request.url).pathname}`;
    const { key, replay } = idempotencyReplay(request, fingerprint);
    if (replay) return replay;
    const idx = mockExpenses.findIndex((item) => item.id === params.id);
    if (idx === -1) {
      return HttpResponse.json(
        {
          success: false,
          message: 'Not found',
          data: null,
          errorCode: 'NOT_FOUND',
          statusCode: StatusCodes.NOT_FOUND,
          requestId: crypto.randomUUID(),
        },
        { status: StatusCodes.NOT_FOUND },
      );
    }
    mockExpenses = mockExpenses.filter((item) => item.id !== params.id);
    const response = { success: true, message: 'Deleted expense', data: { id: String(params.id) }, requestId: crypto.randomUUID() };
    storeIdempotentResponse(key, fingerprint, response);
    return HttpResponse.json(response);
  }),
];
