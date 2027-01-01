import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { env } from '@/config/env';
import TrainerOperationsTrainerAttendanceMain from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/components/TrainerOperationsTrainerAttendanceMain';
import { TRAINER_OPERATIONS_TRAINER_ATTENDANCE_API } from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/config/trainer_operations_trainer_attendance.url_config';
import {
  TrainerAttendanceMockHandlers,
  resetTrainerAttendanceMockData,
} from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/mocks/handlers/TrainerOperationsTrainerAttendanceAttendanceMockHandlers';
import { TRAINER_ATTENDANCE_QUERY_KEYS } from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/utils/TrainerOperationsTrainerAttendanceAttendanceQueryKeys';
import { useTrainerAttendanceStore } from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/state/useTrainerOperationsTrainerAttendanceAttendanceStore';
import { getUser } from '@/lib/api';

let currentRange = 'this_month';

vi.mock('next-intl', () => ({
  useLocale: () => 'en',
  useTranslations: () => (key: string) => key,
}));

const mockEndDate = `${new Date().getUTCFullYear()}-12-31`;
vi.mock('next/navigation', () => ({
  usePathname: () => '/frontend_trainer/trainer_operations/operations_trainer_attendance',
  useSearchParams: () => new URLSearchParams(`range=${currentRange}&startDate=2026-01-01&endDate=${mockEndDate}`),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), back: vi.fn() }),
}));

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...actual,
    getUser: vi.fn(() => ({ id: 's1', tenantId: 'gym-alpha', role: 'TRAINER', name: 'Trainer Demo' })),
  };
});

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => false,
    user: { id: 's1', tenantId: 'gym-alpha', role: 'TRAINER', name: 'Trainer Demo' },
  }),
}));

const defaultHandlers = [
  ...TrainerAttendanceMockHandlers,
  http.get('*/frontend_auth/auth/token', () => HttpResponse.json({ token: null }, { status: StatusCodes.OK })),
];
const server = setupServer(...defaultHandlers);
const apiBase = env.NEXT_PUBLIC_API_URL;
const checkoutMswPattern = TRAINER_OPERATIONS_TRAINER_ATTENDANCE_API.CHECKOUT(':staffId').replace('%3AstaffId', ':staffId');

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }

  return { Wrapper, queryClient };
}

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterAll(() => server.close());
beforeEach(() => {
  currentRange = 'this_month';
  useTrainerAttendanceStore.getState().setViewMode('calendar');
  vi.clearAllMocks();
  resetTrainerAttendanceMockData();
  server.resetHandlers(...defaultHandlers);
});

describe('OperationsTrainerAttendance MSW end-to-end flows', () => {
  it('switches to List view, opens Quick View modal via MSW, and exports CSV cleanly', async () => {
    const createObjectUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-csv');
    const revokeObjectUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);

    const { Wrapper } = createWrapper();
    render(
      <Wrapper>
        <TrainerOperationsTrainerAttendanceMain />
      </Wrapper>
    );

    expect(await screen.findByText('TEXT_MY_ATTENDANCE_TAB')).toBeInTheDocument();

    fireEvent.click(screen.getByText('TEXT_LIST'));
    const viewBtn = await screen.findByTestId('trainer_self_attendance-table-view-att-003');
    fireEvent.click(viewBtn);

    expect(await screen.findByTestId('trainer_self_attendance-quick-view-modal')).toBeInTheDocument();
    fireEvent.click(screen.getByText('TEXT_TA_CLOSE'));
    await waitFor(() => {
      expect(screen.queryByTestId('trainer_self_attendance-quick-view-modal')).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('trainer_attendance-export-csv-button'));
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);

    createObjectUrlSpy.mockRestore();
    revokeObjectUrlSpy.mockRestore();
  }, 20000);

  it('returns 400 VALIDATION.DTO.FAILED, 201 Created, X-Cache: IDEMPOTENCY_HIT replay, and 409 mismatch', async () => {
    const endpoint = `${apiBase}${TRAINER_OPERATIONS_TRAINER_ATTENDANCE_API.BASE}`;
    const invalidRes = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'ta-invalid-1' },
      body: JSON.stringify({ type: 'STAFF', date: '2026-12-29', isSelfCheckIn: true }),
    });
    expect(invalidRes.status).toBe(StatusCodes.BAD_REQUEST);
    const invalidBody = (await invalidRes.json()) as { error: string; errorCode: string; validationErrors?: unknown[] };
    expect(invalidBody.error).toBe('VALIDATION_ERROR');
    expect(invalidBody.errorCode).toBe('VALIDATION.DTO.FAILED');
    expect(invalidBody.validationErrors?.length).toBeGreaterThanOrEqual(1);

    const payload = { type: 'MEMBER', memberId: 'm1', date: '2026-12-29', checkIn: '06:30' };
    const createdRes = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'ta-idem-1' },
      body: JSON.stringify(payload),
    });
    expect(createdRes.status).toBe(StatusCodes.CREATED);

    const replayRes = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'ta-idem-1' },
      body: JSON.stringify(payload),
    });
    expect(replayRes.status).toBe(StatusCodes.CREATED);
    expect(replayRes.headers.get('X-Cache')).toBe('IDEMPOTENCY_HIT');

    const conflictRes = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'ta-idem-1' },
      body: JSON.stringify({ ...payload, checkIn: '07:00' }),
    });
    expect(conflictRes.status).toBe(StatusCodes.CONFLICT);
    const conflictBody = (await conflictRes.json()) as { error: string; errorCode: string };
    expect(conflictBody.error).toBe('CONFLICT');
    expect(conflictBody.errorCode).toBe('IDEMPOTENCY.KEY.PAYLOAD_MISMATCH');
  });

  it('posts trainer self check-in with Idempotency-Key and preserves stable checkout key on retry', async () => {
    const checkInKeys: string[] = [];
    const checkOutKeys: string[] = [];
    let checkOutAttempt = 0;

    server.use(
      http.post(`${apiBase}${TRAINER_OPERATIONS_TRAINER_ATTENDANCE_API.BASE}`, async ({ request }) => {
        checkInKeys.push(request.headers.get('Idempotency-Key') ?? '');
        return HttpResponse.json({
          success: true,
          message: 'Checked in successfully',
          data: null,
        });
      }),
      http.post(`${apiBase}${checkoutMswPattern}`, async ({ request }) => {
        checkOutKeys.push(request.headers.get('Idempotency-Key') ?? '');
        checkOutAttempt += 1;
        if (checkOutAttempt === 1) {
          return HttpResponse.json(
            { success: false, message: 'Checkout temporary outage', data: null, error: 'Checkout temporary outage', errorCode: 'TMP_ERR', statusCode: StatusCodes.INTERNAL_SERVER_ERROR, requestId: 'req-co-1' },
            { status: StatusCodes.INTERNAL_SERVER_ERROR }
          );
        }
        return HttpResponse.json({
          success: true,
          message: 'Checked out successfully',
          data: null,
        });
      })
    );

    const { Wrapper } = createWrapper();
    render(
      <Wrapper>
        <TrainerOperationsTrainerAttendanceMain />
      </Wrapper>
    );

    fireEvent.click(screen.getByText('TEXT_CHECK_IN'));
    await waitFor(() => expect(checkInKeys).toHaveLength(1));
    expect(checkInKeys[0]).toBeTruthy();

    fireEvent.click(screen.getByText('TEXT_CHECK_OUT'));
    await waitFor(() => expect(checkOutAttempt).toBe(1));

    fireEvent.click(screen.getByText('TEXT_CHECK_OUT'));
    await waitFor(() => expect(checkOutAttempt).toBe(2));

    expect(checkOutKeys).toHaveLength(2);
    expect(checkOutKeys[0]).toBeTruthy();
    expect(checkOutKeys[1]).toBe(checkOutKeys[0]);
  });

  it('renders quarterly 3-month log table when range is last_3_months', async () => {
    currentRange = 'last_3_months';
    const { Wrapper } = createWrapper();
    render(
      <Wrapper>
        <TrainerOperationsTrainerAttendanceMain />
      </Wrapper>
    );

    const toggleQuarterlyBtn = await screen.findByText('TEXT_TA_ALL_QUARTER_RECORDS');
    fireEvent.click(toggleQuarterlyBtn);
    expect(await screen.findByText('TEXT_TA_QUARTER_LOG_TITLE')).toBeInTheDocument();
  });

  it('surfaces backend API error state when attendance fetch fails in List mode', async () => {
    server.use(
      http.get(`${apiBase}${TRAINER_OPERATIONS_TRAINER_ATTENDANCE_API.BASE}`, () =>
        HttpResponse.json(
          { success: false, message: 'Backend down', data: null, error: 'Backend down', errorCode: 'ERR_500', statusCode: StatusCodes.INTERNAL_SERVER_ERROR, requestId: 'req-err' },
          { status: StatusCodes.INTERNAL_SERVER_ERROR }
        )
      )
    );

    const { Wrapper } = createWrapper();
    render(
      <Wrapper>
        <TrainerOperationsTrainerAttendanceMain />
      </Wrapper>
    );

    fireEvent.click(screen.getByText('TEXT_LIST'));
    expect(
      await screen.findByTestId('trainer_attendance-attendance-main_unable_to_load_attendance_records')
    ).toHaveTextContent('TEXT_UNABLE_TO_LOAD_ATTENDANCE_RECORDS');
  });

  it('scopes query keys by tenant and user identity', () => {
    vi.mocked(getUser).mockReturnValueOnce({ id: 'u-1', tenantId: 't-1' });
    const first = TRAINER_ATTENDANCE_QUERY_KEYS.records({ page: 1 }, { tenantId: 't-1', userId: 'u-1' });
    const second = TRAINER_ATTENDANCE_QUERY_KEYS.records({ page: 1 }, { tenantId: 't-2', userId: 'u-2' });
    expect(first).not.toEqual(second);
    expect(TRAINER_ATTENDANCE_QUERY_KEYS.myHistory('s1', { tenantId: 't-1', userId: 's1' })).not.toEqual(
      TRAINER_ATTENDANCE_QUERY_KEYS.myHistory('s1', { tenantId: 't-2', userId: 's1' })
    );
  });
});
