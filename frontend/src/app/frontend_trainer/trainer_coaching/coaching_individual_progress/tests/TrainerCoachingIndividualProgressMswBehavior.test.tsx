import { useSyncExternalStore } from 'react';
import { StatusCodes } from 'http-status-codes';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import TrainerCoachingIndividualProgressMain from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/components/TrainerCoachingIndividualProgressMain';
import { TRAINER_COACHING_INDIVIDUAL_PROGRESS_API, TRAINER_COACHING_INDIVIDUAL_PROGRESS_ROUTES } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/config/trainer_coaching_individual_progress.url_config';
import enLocale from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/locales/trainer_coaching_individual_progress_tracking_en.json';
import { TRAINER_PROGRESS_TRACKING_MOCK_PROGRESS_ENTRIES } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/mocks/fixtures/TrainerCoachingIndividualProgressProgressTrackingMockData';
import { TrainerProgressTrackingBrowseMockHandlers } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/mocks/handlers/TrainerCoachingIndividualProgressProgressTrackingBrowseMockHandlers';
import { replaceTrainerProgressTrackingMockProgress } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/mocks/handlers/TrainerCoachingIndividualProgressProgressTrackingMockState';
import { TrainerProgressTrackingMutationMockHandlers } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/mocks/handlers/TrainerCoachingIndividualProgressProgressTrackingMutationMockHandlers';
import { TRAINER_PROGRESS_TRACKING_QUERY_KEYS } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/utils/TrainerCoachingIndividualProgressProgressTrackingQueryKeys';
import { resetTrainerMockMutationReplays } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/mocks/utils/TrainerCoachingIndividualProgressIdempotentMockResponse';

let currentSearch = 'view=individual';
const navListeners = new Set<() => void>();
const updateUrl = (href: string) => {
  const queryIndex = href.indexOf('?');
  currentSearch = queryIndex >= 0 ? href.slice(queryIndex + 1) : '';
  navListeners.forEach((listener) => listener());
};

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: updateUrl, replace: updateUrl }),
  usePathname: () => TRAINER_COACHING_INDIVIDUAL_PROGRESS_ROUTES.LIST,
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
      TRAINER_PROGRESS_TRACKING: enLocale.TRAINER_PROGRESS_TRACKING,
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
  http.get('*/frontend_auth/auth/token', () =>
    HttpResponse.json({ authenticated: false, user: null }, { status: StatusCodes.UNAUTHORIZED }),
  ),
  ...TrainerProgressTrackingBrowseMockHandlers,
  ...TrainerProgressTrackingMutationMockHandlers,
];

const server = setupServer(...defaultHandlers);

function renderMain() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return {
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        <TrainerCoachingIndividualProgressMain />
      </QueryClientProvider>,
    ),
  };
}

describe('coaching_individual_progress MSW behavioral flows', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterAll(() => server.close());

  beforeEach(() => {
    currentSearch = 'view=individual';
    resetTrainerMockMutationReplays();
    replaceTrainerProgressTrackingMockProgress([...TRAINER_PROGRESS_TRACKING_MOCK_PROGRESS_ENTRIES]);
  });

  afterEach(() => {
    server.resetHandlers(...defaultHandlers);
  });

  it('loads members and entries, inspects QuickView, creates an entry, and deletes via Type-to-Confirm', async () => {
    const user = userEvent.setup();
    renderMain();

    await waitFor(() => {
      expect(screen.getByTestId('trainer_progress_tracking-progress-table-row-prog_1')).toBeInTheDocument();
    });
    expect(screen.getByTestId('trainer-progress-summary')).toHaveTextContent('Rahul Sharma');

    await user.click(screen.getByTestId('trainer_progress_tracking-progress-table-view-prog_1'));
    const quickView = await screen.findByTestId('trainer_progress-quick-view-modal');
    expect(within(quickView).getByText('Entry #prog_1')).toBeInTheDocument();
    await user.click(within(quickView).getByRole('button', { name: 'Close' }));
    expect(screen.queryByTestId('trainer_progress-quick-view-modal')).not.toBeInTheDocument();

    await user.click(screen.getByTestId('trainer-individual-progress-add-entry'));
    const modal = await screen.findByTestId('trainer-individual-progress-modal');
    const dateInput = within(modal).getByTestId('trainer_progress_tracking-trainerprogresstrackingmodal-input_3');
    const weightInput = within(modal).getByTestId('trainer_progress_tracking-trainerprogresstrackingmodal-input_4');
    const heightInput = within(modal).getByTestId('trainer_progress_tracking-trainerprogresstrackingmodal-input_5');
    await user.clear(dateInput);
    await user.type(dateInput, '2026-12-10');
    await user.clear(weightInput);
    await user.type(weightInput, '78.4');
    await user.clear(heightInput);
    await user.type(heightInput, '175');
    await user.click(within(modal).getByTestId('trainer_progress_tracking-trainerprogresstrackingmodal-button_13'));

    await waitFor(() => {
      expect(screen.queryByTestId('trainer-individual-progress-modal')).not.toBeInTheDocument();
      expect(screen.getAllByText('78.4 kg').length).toBeGreaterThan(0);
    });

    await user.click(screen.getByTestId('trainer_progress_tracking-progress-table-delete-prog_1'));
    const confirmInput = await screen.findByTestId('trainer_infrastructure-trainerinfrastructureconfirmmodal-input_3');
    await user.type(confirmInput, 'DELETE ENTRY');
    await user.click(screen.getByTestId('trainer_infrastructure-trainerinfrastructureconfirmmodal-button_5'));

    await waitFor(() => {
      expect(screen.queryByTestId('trainer_progress_tracking-progress-table-row-prog_1')).not.toBeInTheDocument();
    });
  }, 15000);

  it('reuses identical UUIDv4 Idempotency-Key on retry and rotates when payload is edited after failure', async () => {
    const user = userEvent.setup();
    const seenKeys: string[] = [];
    let attempt = 0;

    server.use(
      http.post('*/api/v1/trainer/trainer_progress_tracking/:memberId/entries', async ({ request, params }) => {
        attempt += 1;
        seenKeys.push(request.headers.get('Idempotency-Key') ?? '');
        if (attempt <= 2) {
          return HttpResponse.json(
            { success: false, requestId: 'err-1', error: 'Internal Server Error', errorCode: 'SERVER_ERROR', statusCode: StatusCodes.INTERNAL_SERVER_ERROR, message: 'Temporary failure', data: null },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        const body = await request.json() as { date: string; weightKg: number; heightCm: number };
        return HttpResponse.json(
          {
            success: true,
            requestId: 'ok-2',
            message: 'Progress entry created.',
            data: {
              id: 'prog_retry_1',
              memberId: String(params.memberId),
              date: body.date,
              weightKg: body.weightKg,
              heightCm: body.heightCm,
              bmi: 25.1,
              recordedBy: 'Trainer John',
            },
          },
          { status: StatusCodes.CREATED },
        );
      }),
    );

    expect(TRAINER_COACHING_INDIVIDUAL_PROGRESS_API.MEMBERS).toBe('/api/v1/trainer/trainer_progress_tracking/members');
    expect(TRAINER_PROGRESS_TRACKING_QUERY_KEYS.members()).toEqual([
      'trainer_progress_tracking',
      { tenantId: 'no-tenant', branchId: 'all', userId: 'anon' },
      'members',
    ]);

    renderMain();
    await waitFor(() => {
      expect(screen.getByTestId('trainer_progress_tracking-progress-table-row-prog_1')).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('trainer-individual-progress-add-entry'));
    const modal = await screen.findByTestId('trainer-individual-progress-modal');
    const dateInput = within(modal).getByTestId('trainer_progress_tracking-trainerprogresstrackingmodal-input_3');
    const weightInput = within(modal).getByTestId('trainer_progress_tracking-trainerprogresstrackingmodal-input_4');
    const heightInput = within(modal).getByTestId('trainer_progress_tracking-trainerprogresstrackingmodal-input_5');
    await user.clear(dateInput);
    await user.type(dateInput, '2026-12-11');
    await user.clear(weightInput);
    await user.type(weightInput, '77.5');
    await user.clear(heightInput);
    await user.type(heightInput, '175');

    await user.click(within(modal).getByTestId('trainer_progress_tracking-trainerprogresstrackingmodal-button_13'));
    await waitFor(() => expect(seenKeys).toHaveLength(1));
    expect(screen.getByTestId('trainer-individual-progress-modal')).toBeInTheDocument();

    // Identical retry -> exact same UUIDv4 key
    await user.click(within(modal).getByTestId('trainer_progress_tracking-trainerprogresstrackingmodal-button_13'));
    await waitFor(() => expect(seenKeys).toHaveLength(2));
    expect(seenKeys[0]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    expect(seenKeys[1]).toBe(seenKeys[0]);

    // Edited retry -> rotated UUIDv4 key
    await user.clear(weightInput);
    await user.type(weightInput, '76.2');
    await user.click(within(modal).getByTestId('trainer_progress_tracking-trainerprogresstrackingmodal-button_13'));
    await waitFor(() => expect(seenKeys).toHaveLength(3));
    expect(seenKeys[2]).not.toBe(seenKeys[1]);
    expect(seenKeys[2]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  }, 15000);

  it('returns 201 on create, X-Cache replay hit on identical retry, 409 on mismatch, and 400 on invalid DTO', async () => {
    const bad = await fetch('http://localhost/api/v1/trainer/trainer_progress_tracking/1/entries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() },
      body: JSON.stringify({ date: '2026-12-11', weightKg: 10, heightCm: 175 }),
    });
    expect(bad.status).toBe(StatusCodes.BAD_REQUEST);
    expect(((await bad.json()) as { errorCode: string }).errorCode).toBe('VALIDATION.DTO.FAILED');

    const key = crypto.randomUUID();
    const payload = { date: '2026-12-12', weightKg: 74.5, heightCm: 175 };
    const first = await fetch('http://localhost/api/v1/trainer/trainer_progress_tracking/1/entries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
      body: JSON.stringify(payload),
    });
    expect(first.status).toBe(StatusCodes.CREATED);

    const replay = await fetch('http://localhost/api/v1/trainer/trainer_progress_tracking/1/entries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
      body: JSON.stringify(payload),
    });
    expect(replay.status).toBe(StatusCodes.CREATED);
    expect(replay.headers.get('X-Cache')).toBe('IDEMPOTENCY_HIT');

    const conflict = await fetch('http://localhost/api/v1/trainer/trainer_progress_tracking/1/entries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
      body: JSON.stringify({ ...payload, weightKg: 80.1 }),
    });
    expect(conflict.status).toBe(StatusCodes.CONFLICT);
    expect(((await conflict.json()) as { errorCode: string }).errorCode).toBe('IDEMPOTENCY.KEY.PAYLOAD_MISMATCH');
  });
});
