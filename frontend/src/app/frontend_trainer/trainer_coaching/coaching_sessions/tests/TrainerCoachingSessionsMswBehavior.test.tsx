import { useSyncExternalStore } from 'react';
import { StatusCodes } from 'http-status-codes';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import TrainerSessionsMain from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/components/TrainerCoachingSessionsMain';
import { TRAINER_SESSIONS_QUERY_KEYS } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/config/TrainerCoachingSessionsQueryKeys';
import { TRAINER_COACHING_SESSIONS_API, TRAINER_COACHING_SESSIONS_ROUTES } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/config/trainer_coaching_sessions.url_config';
import enLocale from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/locales/coaching_sessions_en.json';
import {
  TrainerSessionsMockHandlers,
  resetTrainerSessionsMockData,
} from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/mocks/handlers/TrainerCoachingSessionsMockHandlers';

let currentSearch = '';
const navListeners = new Set<() => void>();
const updateUrl = (href: string) => {
  const queryIndex = href.indexOf('?');
  currentSearch = queryIndex >= 0 ? href.slice(queryIndex + 1) : '';
  navListeners.forEach((listener) => listener());
};

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: updateUrl, replace: updateUrl }),
  usePathname: () => TRAINER_COACHING_SESSIONS_ROUTES.LIST,
  useSearchParams: () => {
    const serialized = useSyncExternalStore(
      (listener) => {
        navListeners.add(listener);
        return () => navListeners.delete(listener);
      },
      () => currentSearch,
      () => currentSearch,
    );
    return new URLSearchParams(serialized);
  },
}));

vi.mock('next-intl', () => ({
  useLocale: () => 'en',
  useTranslations: (ns?: string) => (key: string, values?: Record<string, string | number>) => {
    const buckets: Record<string, Record<string, string>> = {
      TRAINER_SESSIONS: enLocale.TRAINER_SESSIONS,
      TRAINER_INFRASTRUCTURE: enLocale.TRAINER_INFRASTRUCTURE,
    };
    let text = (ns ? buckets[ns]?.[key] : undefined) ?? key;
    if (values) {
      Object.entries(values).forEach(([varName, val]) => {
        text = text.replaceAll(`{${varName}}`, String(val));
      });
    }
    return text;
  },
}));

vi.mock('@/lib/navigation_guard', () => ({ useTrainerNavigationGuard: () => true }));
vi.mock('@/components/trainer/navigation/TrainerDirtyFormGuard', () => ({
  useTrainerNavigationGuardStore: {
    getState: () => ({ setSourceDirty: vi.fn(), hasDirtySources: () => false }),
  },
}));

const defaultHandlers = [
  http.get('*/frontend_auth/auth/token', () => HttpResponse.json({ token: null }, { status: StatusCodes.OK })),
  ...TrainerSessionsMockHandlers,
];

const server = setupServer(...defaultHandlers);

function renderMain() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <TrainerSessionsMain />
    </QueryClientProvider>,
  );
}

describe('coaching_sessions MSW behavioral flows', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterAll(() => server.close());

  beforeEach(() => {
    currentSearch = '';
    resetTrainerSessionsMockData();
    vi.spyOn(window, 'open').mockImplementation(() => null);
  });

  afterEach(() => {
    server.resetHandlers(...defaultHandlers);
    vi.restoreAllMocks();
  });

  it('loads sessions & booking requests via MSW, declines a booking, exports CSV, and cancels with Type-to-Confirm', async () => {
    const user = userEvent.setup();
    if (!('createObjectURL' in URL)) {
      Object.defineProperty(URL, 'createObjectURL', { value: () => 'blob:mock-csv', writable: true });
    }
    if (!('revokeObjectURL' in URL)) {
      Object.defineProperty(URL, 'revokeObjectURL', { value: () => undefined, writable: true });
    }
    const createObjSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-csv');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);

    renderMain();

    await waitFor(() => {
      expect(screen.getByText('Morning HIIT')).toBeInTheDocument();
      expect(screen.getByTestId('booking-request-card-req-2')).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('decline-booking-req-2'));
    await waitFor(() => {
      expect(screen.queryByTestId('booking-request-card-req-2')).not.toBeInTheDocument();
    });

    await user.click(screen.getByTestId('trainer_sessions-export-csv'));
    expect(createObjSpy).toHaveBeenCalledTimes(1);

    await user.click(screen.getByTestId('trainer_sessions-sessions-cancel-s1'));
    const confirmInput = await screen.findByTestId('trainer_infrastructure-trainerinfrastructureconfirmmodal-input_3');
    await user.type(confirmInput, enLocale.TRAINER_SESSIONS.TEXT_CANCEL_SESSION_CONFIRMATION);
    await user.click(screen.getByTestId('trainer_infrastructure-trainerinfrastructureconfirmmodal-button_5'));

    await waitFor(() => {
      expect(screen.queryByText('Morning HIIT')).not.toBeInTheDocument();
    });
  }, 20000);

  it('reuses the same Idempotency-Key across retry on a failed DELETE and scopes query keys', async () => {
    const user = userEvent.setup();
    const seenKeys: string[] = [];
    let attempt = 0;

    server.use(
      http.delete('*/api/v1/trainer/trainer_sessions/:id', ({ request }) => {
        attempt += 1;
        seenKeys.push(request.headers.get('Idempotency-Key') ?? '');
        if (attempt === 1) {
          return HttpResponse.json(
            { success: false, requestId: 'err-del-1', error: 'Delete failed temporarily', errorCode: 'SERVER_ERROR', statusCode: StatusCodes.INTERNAL_SERVER_ERROR, message: 'Delete failed temporarily', data: null },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return HttpResponse.json({
          success: true,
          requestId: 'ok-del-2',
          message: 'Session cancelled successfully',
          data: null,
        });
      }),
    );

    expect(TRAINER_COACHING_SESSIONS_API.BOOKING_REQUESTS).toBe('/api/v1/trainer/trainer_sessions/booking-requests');
    expect(TRAINER_SESSIONS_QUERY_KEYS.bookingRequests({ tenantId: 'gym-1', branchId: 'all', userId: 'tr-1' })).toEqual([
      'trainer_sessions',
      { tenantId: 'gym-1', branchId: 'all', userId: 'tr-1' },
      'bookingRequests',
    ]);

    renderMain();
    await waitFor(() => {
      expect(screen.getByText('Morning HIIT')).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('trainer_sessions-sessions-cancel-s1'));
    await user.type(
      await screen.findByTestId('trainer_infrastructure-trainerinfrastructureconfirmmodal-input_3'),
      enLocale.TRAINER_SESSIONS.TEXT_CANCEL_SESSION_CONFIRMATION,
    );
    await user.click(screen.getByTestId('trainer_infrastructure-trainerinfrastructureconfirmmodal-button_5'));
    await waitFor(() => expect(seenKeys).toHaveLength(1));

    await user.click(screen.getByTestId('trainer_sessions-sessions-cancel-s1'));
    const retryDialog = await screen.findByRole('dialog');
    await user.type(
      within(retryDialog).getByTestId('trainer_infrastructure-trainerinfrastructureconfirmmodal-input_3'),
      enLocale.TRAINER_SESSIONS.TEXT_CANCEL_SESSION_CONFIRMATION,
    );
    await user.click(within(retryDialog).getByTestId('trainer_infrastructure-trainerinfrastructureconfirmmodal-button_5'));

    await waitFor(() => expect(seenKeys).toHaveLength(2));
    expect(seenKeys[0]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    expect(seenKeys[1]).toBe(seenKeys[0]);
  }, 20000);
});
