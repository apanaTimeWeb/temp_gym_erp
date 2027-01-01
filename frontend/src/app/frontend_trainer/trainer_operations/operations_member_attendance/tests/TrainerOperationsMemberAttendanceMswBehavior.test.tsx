import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { env } from '@/config/env';
import TrainerOperationsMemberAttendanceMembersMain from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/components/TrainerOperationsMemberAttendanceMembersMain';
import { TRAINER_OPERATIONS_MEMBER_ATTENDANCE_API } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/config/trainer_operations_member_attendance.url_config';
import {
  TrainerAttendanceMockHandlers,
  resetTrainerAttendanceMockData,
} from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/mocks/handlers/TrainerOperationsMemberAttendanceAttendanceMockHandlers';
import { TRAINER_ATTENDANCE_QUERY_KEYS } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/utils/TrainerOperationsMemberAttendanceAttendanceQueryKeys';
import { getUser } from '@/lib/api';

vi.mock('next-intl', () => ({
  useLocale: () => 'en',
  useTranslations: () => (key: string) => key,
}));

vi.mock('next/navigation', () => ({
  usePathname: () => '/trainer/operations/member-attendance',
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), back: vi.fn() }),
}));

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...actual,
    getUser: vi.fn(() => ({ id: 'trainer-1', tenantId: 'gym-alpha', role: 'TRAINER', name: 'Coach Alex' })),
  };
});

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => false,
    user: { id: 'trainer-1', tenantId: 'gym-alpha', role: 'TRAINER', name: 'Coach Alex' },
  }),
}));

const defaultHandlers = [
  ...TrainerAttendanceMockHandlers,
  http.get('*/frontend_auth/auth/token', () => HttpResponse.json({ token: null }, { status: StatusCodes.OK })),
];
const server = setupServer(...defaultHandlers);
const apiBase = env.NEXT_PUBLIC_API_URL;
const checkoutMswPattern = TRAINER_OPERATIONS_MEMBER_ATTENDANCE_API.CHECKOUT(':staffId').replace('%3AstaffId', ':staffId');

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
  vi.clearAllMocks();
  resetTrainerAttendanceMockData();
  server.resetHandlers(...defaultHandlers);
});

describe('OperationsMemberAttendance MSW end-to-end flows', () => {
  it('loads attendance rows via MSW, opens Quick View modal, and exports CSV cleanly', async () => {
    const createObjectUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-csv');
    const revokeObjectUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);

    const { Wrapper } = createWrapper();
    render(
      <Wrapper>
        <TrainerOperationsMemberAttendanceMembersMain />
      </Wrapper>
    );

    const firstViewButton = await screen.findByTestId('trainer_attendance-table-view-att-001');
    fireEvent.click(firstViewButton);

    expect(await screen.findByTestId('trainer_attendance-quick-view-modal')).toBeInTheDocument();
    fireEvent.click(screen.getByText('TEXT_MA_CLOSE'));
    await waitFor(() => {
      expect(screen.queryByTestId('trainer_attendance-quick-view-modal')).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('trainer-member-attendance-export-csv'));
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);

    createObjectUrlSpy.mockRestore();
    revokeObjectUrlSpy.mockRestore();
  });

  it('supports Quick Mark check-in with Idempotency-Key and status-filtered member view', async () => {
    let postedHeaders: Headers | null = null;
    server.use(
      http.post(`${apiBase}${TRAINER_OPERATIONS_MEMBER_ATTENDANCE_API.BASE}`, async ({ request }) => {
        postedHeaders = request.headers;
        const body = (await request.json()) as { memberId?: string; date?: string; checkIn?: string };
        return HttpResponse.json({
          success: true,
          data: {
            id: 'att-quick-1',
            type: 'MEMBER',
            memberId: body.memberId ?? 'm3',
            member: { id: 'm3', name: 'Amit Kumar' },
            date: body.date ?? '2026-12-18',
            checkIn: body.checkIn ?? '08:00',
            status: 'PRESENT',
            checkInMethod: 'MANUAL',
          },
        });
      })
    );

    const { Wrapper } = createWrapper();
    render(
      <Wrapper>
        <TrainerOperationsMemberAttendanceMembersMain />
      </Wrapper>
    );

    await screen.findByTestId('trainer_attendance-table-view-att-001');

    fireEvent.click(screen.getByTestId('trainer-member-attendance-toggle-quick-mark'));
    const quickInput = await screen.findByTestId('trainer-attendance-quick-mark-input');
    fireEvent.change(quickInput, { target: { value: 'Amit' } });

    const markBtn = await screen.findByTestId('quick-mark-btn-m3');
    fireEvent.click(markBtn);

    await waitFor(() => {
      expect(postedHeaders?.get('Idempotency-Key')).toBeTruthy();
    });

    fireEvent.change(screen.getByTestId('trainer-member-attendance-filter-status'), {
      target: { value: 'IN_GYM' },
    });
    expect(screen.getByTestId('trainer-member-attendance-filter-status')).toHaveValue('IN_GYM');
  }, 20000);

  it('posts member checkout via MSW and preserves stable Idempotency-Key on retry', async () => {
    const seenKeys: string[] = [];
    let attempt = 0;

    server.use(
      http.post(`${apiBase}${checkoutMswPattern}`, ({ request, params }) => {
        seenKeys.push(request.headers.get('Idempotency-Key') ?? '');
        attempt += 1;
        if (attempt === 1) {
          return HttpResponse.json({ success: false, message: 'Temporary checkout gateway error', error: 'Temporary checkout gateway error' }, { status: StatusCodes.INTERNAL_SERVER_ERROR });
        }
        return HttpResponse.json({
          success: true,
          data: {
            id: String(params.staffId),
            checkOut: '18:30',
            status: 'CHECKED_OUT',
          },
        });
      })
    );

    const { Wrapper } = createWrapper();
    render(
      <Wrapper>
        <TrainerOperationsMemberAttendanceMembersMain />
      </Wrapper>
    );

    const checkoutButtons = await screen.findAllByTitle('TEXT_CHECK_OUT');
    expect(checkoutButtons.length).toBeGreaterThan(0);

    fireEvent.click(checkoutButtons[0]!);
    await waitFor(() => expect(attempt).toBe(1));

    fireEvent.click(checkoutButtons[0]!);
    await waitFor(() => expect(attempt).toBe(2));

    expect(seenKeys).toHaveLength(2);
    expect(seenKeys[0]).toBeTruthy();
    expect(seenKeys[1]).toBe(seenKeys[0]);
  });

  it('surfaces backend API error state with retry action when attendance fetch fails', async () => {
    server.use(
      http.get(`${apiBase}${TRAINER_OPERATIONS_MEMBER_ATTENDANCE_API.BASE}`, () =>
        HttpResponse.json({ success: false, message: 'Backend down', error: 'Backend down' }, { status: StatusCodes.INTERNAL_SERVER_ERROR })
      )
    );

    const { Wrapper } = createWrapper();
    render(
      <Wrapper>
        <TrainerOperationsMemberAttendanceMembersMain />
      </Wrapper>
    );

    expect(await screen.findByTestId('trainer_attendance-main-error_state')).toHaveTextContent(
      'TEXT_UNABLE_TO_LOAD_ATTENDANCE_RECORDS'
    );
  });

  it('scopes query keys by tenant and user identity', () => {
    const mockedGetUser = vi.mocked(getUser);
    mockedGetUser.mockReturnValueOnce({ id: 'u-1', tenantId: 't-1' } as ReturnType<typeof getUser>);
    const first = TRAINER_ATTENDANCE_QUERY_KEYS.records({ page: 1 }, { tenantId: 't-1', userId: 'u-1' });
    const second = TRAINER_ATTENDANCE_QUERY_KEYS.records({ page: 1 }, { tenantId: 't-2', userId: 'u-2' });
    expect(first).not.toEqual(second);
  });
});
