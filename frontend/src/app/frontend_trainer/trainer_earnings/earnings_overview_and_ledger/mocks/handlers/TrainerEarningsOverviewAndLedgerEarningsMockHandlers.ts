// RESPONSIBILITY: Provides feature-owned mutable/read mock behavior for earnings queries, server-side ledger filters, and advance requests.
import { http, HttpResponse, delay } from 'msw';
import { StatusCodes } from 'http-status-codes';
import { TRAINER_EARNINGS_MOCK_EARNINGS_DATA } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/mocks/fixtures/TrainerEarningsOverviewAndLedgerEarningsMockData';
import { TRAINER_EARNINGS_OVERVIEW_AND_LEDGER_API } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/config/trainer_earnings_overview_and_ledger.url_config';
import { TrainerEarningsAdvanceRequestSchema } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/schemas/TrainerEarningsOverviewAndLedgerEarningsDomainSchemas';

/** Canonical mock transport envelope; keep feature DTO shape and verified status codes. */
const trainerMockJson = (body: unknown, init?: Parameters<typeof HttpResponse.json>[1]) => {
  if (!body || typeof body !== 'object' || !('success' in body)) return HttpResponse.json(body as Parameters<typeof HttpResponse.json>[0], init);
  const response = body as Record<string, unknown>;
  const success = response.success === true;
  const statusCode = init?.status ?? StatusCodes.BAD_REQUEST;
  return HttpResponse.json({
    ...response,
    requestId: typeof response.requestId === 'string' ? response.requestId : crypto.randomUUID(),
    ...(!success ? {
      data: null,
      errorCode: typeof response.errorCode === 'string' ? response.errorCode : `MOCK_HTTP_${statusCode}`,
      statusCode,
    } : {}),
  }, { ...init, status: success ? init?.status : statusCode });
};

const replayedAdvanceKeys = new Map<string, string>();

export const TrainerEarningsMockHandlers = [
  http.get(`*${TRAINER_EARNINGS_OVERVIEW_AND_LEDGER_API.DATA}`, async ({ request }) => {
    await delay(50);
    const url = new URL(request.url);
    const search = url.searchParams.get('search')?.trim().toLowerCase() ?? '';
    const statusFilter = url.searchParams.get('status')?.trim().toLowerCase() ?? '';
    const typeFilter = url.searchParams.get('type')?.trim().toLowerCase() ?? '';
    const startDate = url.searchParams.get('startDate') ?? '';
    const endDate = url.searchParams.get('endDate') ?? '';
    const page = Number(url.searchParams.get('page') ?? '1');
    const limit = Number(url.searchParams.get('limit') ?? '10');
    if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
      return trainerMockJson({ success: false, message: 'Invalid pagination values.', data: null }, { status: StatusCodes.BAD_REQUEST });
    }
    const sortBy = url.searchParams.get('sortBy') ?? 'date';
    if (!['date', 'description', 'amount', 'type', 'status'].includes(sortBy)) {
      return trainerMockJson({ success: false, message: 'Invalid earnings sort field.', data: null }, { status: StatusCodes.BAD_REQUEST });
    }
    const sortDirection = url.searchParams.get('sortDirection') === 'asc' ? 'asc' : 'desc';

    const filteredHistory = TRAINER_EARNINGS_MOCK_EARNINGS_DATA.history.filter((row) => {
      const matchesSearch = !search || row.description.toLowerCase().includes(search);
      const matchesStatus = !statusFilter || row.status.toLowerCase() === statusFilter;
      const matchesType = !typeFilter || row.type.toLowerCase().includes(typeFilter);
      const matchesStart = !startDate || row.date >= startDate;
      const matchesEnd = !endDate || row.date <= endDate;
      return matchesSearch && matchesStatus && matchesType && matchesStart && matchesEnd;
    });

    const sortedHistory = [...filteredHistory].sort((left, right) => {
      const leftValue = left[sortBy as keyof typeof left];
      const rightValue = right[sortBy as keyof typeof right];
      const leftKey = typeof leftValue === 'string' ? leftValue.toLowerCase() : Number(leftValue ?? 0);
      const rightKey = typeof rightValue === 'string' ? rightValue.toLowerCase() : Number(rightValue ?? 0);
      const comparison = leftKey < rightKey ? -1 : leftKey > rightKey ? 1 : 0;
      return sortDirection === 'asc' ? comparison : -comparison;
    });

    const offset = (page - 1) * limit;
    const history = sortedHistory.slice(offset, offset + limit);
    return trainerMockJson({
      success: true,
      message: 'Earnings data fetched successfully',
      data: {
        ...TRAINER_EARNINGS_MOCK_EARNINGS_DATA,
        history,
        historyTotal: filteredHistory.length,
        historyPage: page,
        historyLimit: limit,
        totalPages: Math.max(1, Math.ceil(filteredHistory.length / limit)),
      },
    });
  }),

  http.post(`*${TRAINER_EARNINGS_OVERVIEW_AND_LEDGER_API.ADVANCE_REQUEST}`, async ({ request }) => {
    await delay(50);
    const key = request.headers.get('Idempotency-Key')?.trim() ?? '';
    const raw = await request.json();
    const parsed = TrainerEarningsAdvanceRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return trainerMockJson({ success: false, message: 'Invalid advance request fields.', data: null }, { status: StatusCodes.UNPROCESSABLE_ENTITY });
    }
    if (key && replayedAdvanceKeys.has(key)) {
      return trainerMockJson({ success: true, message: replayedAdvanceKeys.get(key)!, data: null });
    }
    const message = 'Advance payout request submitted.';
    if (key) replayedAdvanceKeys.set(key, message);
    return trainerMockJson({ success: true, message, data: null });
  }),
];
