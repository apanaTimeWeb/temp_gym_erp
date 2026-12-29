import type { ReactNode } from 'react';
import { StatusCodes } from 'http-status-codes';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { env } from '@/config/env';
import TrainerOperationsWeeklyAvailabilityMain from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/components/TrainerOperationsWeeklyAvailabilityMain';
import { TRAINER_OPERATIONS_WEEKLY_AVAILABILITY_API } from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/config/trainer_operations_weekly_availability.url_config';
import {
  TrainerScheduleMockHandlers,
  resetTrainerScheduleMockData,
} from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/mocks/handlers/TrainerOperationsWeeklyAvailabilityScheduleMockHandlers';
import { TRAINER_SCHEDULE_MOCK_AVAILABILITY } from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/mocks/fixtures/TrainerOperationsWeeklyAvailabilityScheduleMockData';
import { TRAINER_SCHEDULE_QUERY_KEYS } from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/utils/TrainerOperationsWeeklyAvailabilityScheduleQueryKeys';
import { getUser } from '@/lib/api';

vi.mock('next-intl', () => ({
  useLocale: () => 'en',
  useTranslations: () => (key: string) => key,
}));

vi.mock('next/navigation', () => ({
  usePathname: () => '/frontend_trainer/trainer_operations/operations_weekly_availability',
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
  ...TrainerScheduleMockHandlers,
  http.get('*/frontend_auth/auth/token', () => HttpResponse.json({ token: null }, { status: StatusCodes.OK })),
];
const server = setupServer(...defaultHandlers);
const apiBase = env.NEXT_PUBLIC_API_URL;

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
  resetTrainerScheduleMockData();
  server.resetHandlers(...defaultHandlers);
});

describe('OperationsWeeklyAvailability MSW end-to-end flows', () => {
  it('loads weekly availability from MSW, toggles day slots, and preserves Idempotency-Key across retry', async () => {
    const seenKeys: string[] = [];
    let patchAttempts = 0;

    server.use(
      http.patch(`${apiBase}${TRAINER_OPERATIONS_WEEKLY_AVAILABILITY_API.AVAILABILITY}`, async ({ request }) => {
        seenKeys.push(request.headers.get('Idempotency-Key') ?? '');
        patchAttempts += 1;
        if (patchAttempts === 1) {
          return HttpResponse.json(
            {
              success: false,
              message: 'Temporary save failure',
              data: null,
              error: 'Internal Server Error',
              errorCode: 'TMP_ERR',
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
              requestId: crypto.randomUUID(),
            },
            { status: StatusCodes.INTERNAL_SERVER_ERROR }
          );
        }
        const payload = await request.json();
        return HttpResponse.json({
          success: true,
          message: 'Availability saved successfully',
          data: payload,
          requestId: crypto.randomUUID(),
        });
      })
    );

    const { Wrapper } = createWrapper();
    render(
      <Wrapper>
        <TrainerOperationsWeeklyAvailabilityMain />
      </Wrapper>
    );

    const saturdayToggle = await screen.findByTestId('trainer_schedule-weekly-availability-toggle-saturday');
    const submitButton = screen.getByTestId('trainer_schedule-schedule-weekly_availability_submit');
    const discardButton = screen.getByTestId('trainer_schedule-trainerscheduleweeklyavailability-button_6');

    expect(submitButton).toBeDisabled();
    expect(discardButton).toBeDisabled();

    fireEvent.click(saturdayToggle);

    await waitFor(() => {
      expect(submitButton).toBeEnabled();
      expect(discardButton).toBeEnabled();
    });

    fireEvent.click(submitButton);
    await waitFor(() => expect(patchAttempts).toBe(1));

    fireEvent.click(submitButton);
    await waitFor(() => expect(patchAttempts).toBe(2));

    expect(seenKeys).toHaveLength(2);
    expect(seenKeys[0]).toBeTruthy();
    expect(seenKeys[1]).toBe(seenKeys[0]);
  }, 20000);

  it('returns 400 VALIDATION.DTO.FAILED, replays with X-Cache: IDEMPOTENCY_HIT, and 409 on payload mismatch', async () => {
    const endpoint = `${apiBase}${TRAINER_OPERATIONS_WEEKLY_AVAILABILITY_API.AVAILABILITY}`;
    const invalidRes = await fetch(endpoint, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'wa-invalid-1' },
      body: JSON.stringify([{ day: 'Monday', isAvailable: true, startTime: '18:00', endTime: '06:00' }]),
    });
    expect(invalidRes.status).toBe(StatusCodes.BAD_REQUEST);
    const invalidBody = (await invalidRes.json()) as { error: string; errorCode: string; validationErrors?: unknown[] };
    expect(invalidBody.error).toBe('VALIDATION_ERROR');
    expect(invalidBody.errorCode).toBe('VALIDATION.DTO.FAILED');
    expect(invalidBody.validationErrors?.length).toBeGreaterThanOrEqual(1);

    const payload = TRAINER_SCHEDULE_MOCK_AVAILABILITY;
    const okRes = await fetch(endpoint, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'wa-idem-1' },
      body: JSON.stringify(payload),
    });
    expect(okRes.status).toBe(StatusCodes.OK);

    const replayRes = await fetch(endpoint, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'wa-idem-1' },
      body: JSON.stringify(payload),
    });
    expect(replayRes.status).toBe(StatusCodes.OK);
    expect(replayRes.headers.get('X-Cache')).toBe('IDEMPOTENCY_HIT');

    const mutated = payload.map((slot, idx) => (idx === 0 ? { ...slot, isAvailable: !slot.isAvailable } : slot));
    const conflictRes = await fetch(endpoint, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'wa-idem-1' },
      body: JSON.stringify(mutated),
    });
    expect(conflictRes.status).toBe(StatusCodes.CONFLICT);
    const conflictBody = (await conflictRes.json()) as { error: string; errorCode: string };
    expect(conflictBody.error).toBe('CONFLICT');
    expect(conflictBody.errorCode).toBe('IDEMPOTENCY.KEY.PAYLOAD_MISMATCH');
  });

  it('asks for confirmation before discarding unsaved availability edits', async () => {
    const { Wrapper } = createWrapper();
    render(
      <Wrapper>
        <TrainerOperationsWeeklyAvailabilityMain />
      </Wrapper>
    );

    const sundayToggle = await screen.findByTestId('trainer_schedule-weekly-availability-toggle-sunday');
    const startInput = screen.getByTestId('trainer_schedule-weekly-availability-start-sunday');
    expect(startInput).toBeDisabled();

    fireEvent.click(sundayToggle);
    await waitFor(() => expect(startInput).toBeEnabled());

    fireEvent.click(screen.getByTestId('trainer_schedule-trainerscheduleweeklyavailability-button_6'));
    const confirmDiscardButton = await screen.findByTestId('trainer_infrastructure-trainerinfrastructureconfirmmodal-button_5');
    fireEvent.click(confirmDiscardButton);

    await waitFor(() => {
      expect(startInput).toBeDisabled();
    });
  });

  it('renders error fallback on schedule load failure and recovers on Retry click', async () => {
    let shouldFail = true;
    server.use(
      http.get(`${apiBase}${TRAINER_OPERATIONS_WEEKLY_AVAILABILITY_API.SCHEDULE}`, () => {
        if (shouldFail) {
          shouldFail = false;
          return HttpResponse.json(
            {
              success: false,
              message: 'Schedule service down',
              data: null,
              error: 'Internal Server Error',
              errorCode: 'SVC_DOWN',
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
              requestId: crypto.randomUUID(),
            },
            { status: StatusCodes.INTERNAL_SERVER_ERROR }
          );
        }
        return HttpResponse.json({
          success: true,
          message: 'Recovered',
          data: { availability: TRAINER_SCHEDULE_MOCK_AVAILABILITY, leaves: [] },
          requestId: crypto.randomUUID(),
        });
      })
    );

    const { Wrapper } = createWrapper();
    render(
      <Wrapper>
        <TrainerOperationsWeeklyAvailabilityMain />
      </Wrapper>
    );

    expect(await screen.findByTestId('trainer_schedule-weekly-availability_error_state')).toHaveTextContent(
      'TEXT_UNABLE_TO_LOAD_YOUR_WEEKLY_AVAILABILITY'
    );

    fireEvent.click(screen.getByTestId('trainer_schedule-trainerscheduleweeklyavailability-button_1'));
    expect(await screen.findByTestId('trainer_schedule-weekly-availability-toggle-monday')).toBeInTheDocument();
  });

  it('scopes schedule query keys by tenant, branch, and user identity', () => {
    vi.mocked(getUser).mockReturnValueOnce({ id: 'trainer-a', tenantId: 'gym-1' });
    const first = TRAINER_SCHEDULE_QUERY_KEYS.schedule({ tenantId: 'gym-1', userId: 'trainer-a' });
    const second = TRAINER_SCHEDULE_QUERY_KEYS.schedule({ tenantId: 'gym-2', userId: 'trainer-b' });
    expect(first).toEqual(['trainer_schedule', { tenantId: 'gym-1', branchId: 'all', userId: 'trainer-a' }, 'schedule']);
    expect(second).toEqual(['trainer_schedule', { tenantId: 'gym-2', branchId: 'all', userId: 'trainer-b' }, 'schedule']);
    expect(first).not.toEqual(second);
  });
});
