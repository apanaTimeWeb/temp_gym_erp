import '@testing-library/jest-dom/vitest';
import { StatusCodes } from 'http-status-codes';
import { useSyncExternalStore } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import TrainerCoachingWorkoutPlansMain from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/components/TrainerCoachingWorkoutPlansMain';
import { TRAINER_WORKOUT_QUERY_KEYS } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/config/TrainerCoachingWorkoutPlansQueryKeys';
import { TRAINER_COACHING_WORKOUT_PLANS_API, TRAINER_COACHING_WORKOUT_PLANS_ROUTES } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/config/trainer_coaching_workout_plans.url_config';
import enLocale from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/locales/trainer_coaching_workout_plans_en.json';
import {
  TrainerWorkoutMockHandlers,
  resetTrainerWorkoutMockData,
} from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/mocks/handlers/TrainerCoachingWorkoutPlansMockHandlers';
import { useTrainerWorkoutStore } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/state/useTrainerCoachingWorkoutPlansStore';

let currentSearch = '';
const navListeners = new Set<() => void>();
const updateUrl = (href: string) => {
  const queryIndex = href.indexOf('?');
  currentSearch = queryIndex >= 0 ? href.slice(queryIndex + 1) : '';
  navListeners.forEach((listener) => listener());
};

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: updateUrl, replace: updateUrl }),
  usePathname: () => TRAINER_COACHING_WORKOUT_PLANS_ROUTES.LIST,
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
      TRAINER_WORKOUT: enLocale.TRAINER_WORKOUT,
      TRAINER_INFRASTRUCTURE: enLocale.TRAINER_INFRASTRUCTURE,
      TRAINER_SHELL: enLocale.TRAINER_SHELL,
    };
    let text = (ns ? buckets[ns]?.[key] : undefined) ?? key;
    if (values) {
      for (const [varName, val] of Object.entries(values)) {
        text = text.replaceAll(`{${varName}}`, String(val));
      }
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
  ...TrainerWorkoutMockHandlers,
];

const server = setupServer(...defaultHandlers);

function renderMain() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <TrainerCoachingWorkoutPlansMain />
    </QueryClientProvider>,
  );
}

describe('coaching_workout_plans MSW behavioral flows', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterAll(() => server.close());

  beforeEach(() => {
    currentSearch = '';
    resetTrainerWorkoutMockData();
    useTrainerWorkoutStore.setState({ showWkModal: false, editWorkoutId: null, cloneSourceWorkout: null });
  });

  afterEach(() => {
    server.resetHandlers(...defaultHandlers);
    vi.restoreAllMocks();
  });

  it('loads workout plans via MSW, supports QuickView + Clone preview, and assigns members with Idempotency-Key', async () => {
    const user = userEvent.setup();
    const assignRequests: { url: string; key: string; body: unknown }[] = [];
    server.events.on('request:start', async ({ request }) => {
      if (request.method === 'POST' && request.url.includes('/assign')) {
        assignRequests.push({
          url: request.url,
          key: request.headers.get('Idempotency-Key') ?? '',
          body: await request.clone().json(),
        });
      }
    });

    renderMain();
    expect(await screen.findByText('Full Body Fundamentals')).toBeInTheDocument();

    // QuickView + Clone prefill flow (Full Body Fundamentals is index 1 under ascending name sort)
    const viewButtons = screen.getAllByTestId('trainer_workout-trainerworkoutplancard-button_view');
    await user.click(viewButtons[1]!);
    expect(await screen.findByText('Exercise Breakdown')).toBeInTheDocument();
    await user.click(screen.getByTestId('trainer_workout-quick-view-clone'));
    expect(await screen.findByText('Clone Workout Plan')).toBeInTheDocument();
    expect(screen.getByTestId('trainer_workout-trainerworkoutmodal-input_3')).toHaveValue('Full Body Fundamentals (Copy)');
    await user.click(screen.getByTestId('trainer_workout-trainerworkoutmodal-button_13'));

    // Assign plan flow (loaded from module-owned ASSIGNED_MEMBERS endpoint)
    const assignButtons = screen.getAllByTestId('trainer_workout-trainerworkoutplancard-button_assign');
    await user.click(assignButtons[1]!);
    expect(await screen.findByText('Aarav Sharma')).toBeInTheDocument();
    await user.click(screen.getByLabelText('Aarav Sharma'));
    await user.click(screen.getByLabelText('Priya Nair'));
    await user.click(screen.getByTestId('trainer_workout-assignmodal-button-submit'));

    await waitFor(() => expect(screen.queryByTestId('trainer_workout-assign-modal')).not.toBeInTheDocument());
    expect(assignRequests).toHaveLength(1);
    expect(assignRequests[0]?.url).toContain(TRAINER_COACHING_WORKOUT_PLANS_API.ASSIGN_WORKOUT('wk-1'));
    expect(assignRequests[0]?.key).not.toBe('');
    expect(assignRequests[0]?.body).toEqual({ memberIds: ['m-1', 'm-2'] });
  }, 20000);

  it('creates a workout plan with an exercise row and preserves Delete Idempotency-Key across failed retries', async () => {
    const user = userEvent.setup();
    const deleteKeys: string[] = [];
    let failFirstDelete = true;

    server.use(
      http.delete(`*${TRAINER_COACHING_WORKOUT_PLANS_API.WORKOUTS}/:id`, ({ request }) => {
        deleteKeys.push(request.headers.get('Idempotency-Key') ?? '');
        if (failFirstDelete) {
          failFirstDelete = false;
          return HttpResponse.json(
            { success: false, message: 'Temporary server error', data: null, error: 'Temporary server error', errorCode: 'SERVER_ERROR', statusCode: StatusCodes.INTERNAL_SERVER_ERROR, requestId: 'err-del' },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return HttpResponse.json({ success: true, message: 'Deleted', data: null, requestId: 'ok-del' });
      }),
    );

    renderMain();
    expect(await screen.findByText('Core & Cardio Blast')).toBeInTheDocument();

    // Create plan
    await user.click(screen.getByTestId('trainer-coaching_workout_plans-add'));
    await user.type(screen.getByTestId('trainer_workout-trainerworkoutmodal-input_3'), 'Hypertrophy Block');
    await user.clear(screen.getByTestId('trainer_workout-trainerworkoutmodal-input_5'));
    await user.type(screen.getByTestId('trainer_workout-trainerworkoutmodal-input_5'), '4');
    await user.type(screen.getByTestId('trainer_workout-trainerworkoutmodal-input_6'), 'Strength');
    await user.type(screen.getByTestId('trainer_workout-trainerworkoutmodal-input_7'), '50 mins');
    await user.click(screen.getByTestId('trainer_workout-trainerworkoutexercisefields-button_1'));
    const exInputs = screen.getAllByPlaceholderText('e.g. Barbell Bench Press');
    await user.type(exInputs[0]!, 'Goblet Squat');
    await user.click(screen.getByTestId('trainer_workout-workout-modal_submit'));

    expect(await screen.findByText('Hypertrophy Block', {}, { timeout: 3000 })).toBeInTheDocument();

    // First delete attempt -> 500
    const deleteButtons = screen.getAllByTestId('trainer_workout-trainerworkoutplancard-button_2');
    await user.click(deleteButtons[0]!);
    fireEvent.change(screen.getByTestId('trainer_infrastructure-trainerinfrastructureconfirmmodal-input_3'), { target: { value: 'DELETE PLAN' } });
    await user.click(screen.getByTestId('trainer_infrastructure-trainerinfrastructureconfirmmodal-button_5'));
    await waitFor(() => expect(deleteKeys).toHaveLength(1));

    // Retry delete -> reuses identical Idempotency-Key
    const retryDeleteButtons = screen.getAllByTestId('trainer_workout-trainerworkoutplancard-button_2');
    await user.click(retryDeleteButtons[0]!);
    fireEvent.change(screen.getByTestId('trainer_infrastructure-trainerinfrastructureconfirmmodal-input_3'), { target: { value: 'DELETE PLAN' } });
    await user.click(screen.getByTestId('trainer_infrastructure-trainerinfrastructureconfirmmodal-button_5'));

    await waitFor(() => expect(deleteKeys).toHaveLength(2));
    expect(deleteKeys[0]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    expect(deleteKeys[1]).toBe(deleteKeys[0]);
  }, 20000);

  it('produces tenant-, branch-, and user-scoped query keys to prevent cache leaks across sessions', () => {
    const scopeA = TRAINER_WORKOUT_QUERY_KEYS.plansAll({ tenantId: 'gym-a', branchId: 'br-1', userId: 'trainer-1' });
    const scopeB = TRAINER_WORKOUT_QUERY_KEYS.plansAll({ tenantId: 'gym-b', branchId: 'br-1', userId: 'trainer-1' });
    const membersScope = TRAINER_WORKOUT_QUERY_KEYS.assignedMembers({ tenantId: 'gym-a', branchId: 'br-1', userId: 'trainer-1' });
    expect(scopeA).not.toEqual(scopeB);
    expect(membersScope).toEqual(['trainer_workout', { tenantId: 'gym-a', branchId: 'br-1', userId: 'trainer-1' }, 'assigned-members']);
  });
});
