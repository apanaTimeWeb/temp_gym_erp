import '@testing-library/jest-dom/vitest';
import { StatusCodes } from 'http-status-codes';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { TrainerWorkoutApiError } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/api/TrainerCoachingWorkoutPlansApi';
import TrainerCoachingWorkoutPlansMain from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/components/TrainerCoachingWorkoutPlansMain';
import TrainerCoachingWorkoutPlansSectionErrorBoundary from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/components/TrainerCoachingWorkoutPlansSectionErrorBoundary';
import { TRAINER_COACHING_WORKOUT_PLANS_ROUTES } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/config/trainer_coaching_workout_plans.url_config';
import hiLocale from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/locales/trainer_coaching_workout_plans_hi.json';
import {
  TrainerWorkoutMockHandlers,
  resetTrainerWorkoutMockData,
} from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/mocks/handlers/TrainerCoachingWorkoutPlansMockHandlers';
import { TrainerWorkoutCreateWorkoutPlanSchema } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/schemas/TrainerCoachingWorkoutPlansDomainSchemas';
import { resolveWorkoutPlansQueryScope } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/utils/TrainerCoachingWorkoutPlansQueryScope';
import { TrainerInfrastructureUserSafeError } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/utils/TrainerCoachingWorkoutPlansTrainerInfrastructureUserSafeError';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => TRAINER_COACHING_WORKOUT_PLANS_ROUTES.LIST,
  useSearchParams: () => new URLSearchParams(''),
}));

vi.mock('next-intl', () => ({
  useLocale: () => 'hi',
  useTranslations: (ns?: string) => (key: string, values?: Record<string, string | number>) => {
    const buckets: Record<string, Record<string, string>> = {
      TRAINER_WORKOUT: hiLocale.TRAINER_WORKOUT,
      TRAINER_INFRASTRUCTURE: hiLocale.TRAINER_INFRASTRUCTURE,
      TRAINER_SHELL: hiLocale.TRAINER_SHELL,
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

describe('coaching_workout_plans security and safety regressions', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterAll(() => server.close());

  beforeEach(() => {
    resetTrainerWorkoutMockData();
  });

  afterEach(() => {
    server.resetHandlers(...defaultHandlers);
    vi.restoreAllMocks();
  });

  it('surfaces only typed TrainerWorkoutApiError messages and hides raw Error text', () => {
    const domainError = new TrainerWorkoutApiError('Plan name already exists.', 'DUPLICATE_PLAN', StatusCodes.CONFLICT);
    expect(TrainerInfrastructureUserSafeError(domainError, 'Fallback message')).toBe('Plan name already exists.');
    expect(TrainerInfrastructureUserSafeError(new Error('Internal SQL stack dump'), 'Fallback message')).toBe('Fallback message');
    expect(TrainerInfrastructureUserSafeError(new Error('Network timeout'), 'Fallback message')).toBe('Fallback message');
  });

  it('returns deterministic tenant, branch, and user scope slots without a sync session user', () => {
    expect(resolveWorkoutPlansQueryScope()).toEqual({
      tenantId: 'no-tenant',
      branchId: 'all',
      userId: 'anon',
    });
  });

  it('enforces ERR_WP_NAME_MAX, ERR_INSTRUCTIONS_MAX, and duration <= 40 schema bounds', () => {
    const result = TrainerWorkoutCreateWorkoutPlanSchema.safeParse({
      name: 'a'.repeat(121),
      level: 'Beginner',
      days: 3,
      exercises: 1,
      focus: 'Strength',
      duration: 'd'.repeat(41),
      instructions: 'b'.repeat(1001),
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.message === 'ERR_WP_NAME_MAX')).toBe(true);
      expect(result.error.issues.some((issue) => issue.message === 'ERR_INSTRUCTIONS_MAX')).toBe(true);
      expect(result.error.issues.some((issue) => issue.path.includes('duration'))).toBe(true);
    }
  });

  it('isolates render errors in SectionErrorBoundary and recovers via Retry', async () => {
    const user = userEvent.setup();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let shouldThrow = true;

    function FlakyChild() {
      if (shouldThrow) throw new Error('Simulated banner failure');
      return <div>Recovered workout section</div>;
    }

    render(
      <TrainerCoachingWorkoutPlansSectionErrorBoundary
        sectionName="banner"
        title={hiLocale.TRAINER_WORKOUT.TEXT_WP_SECTION_ERROR_TITLE}
        description={hiLocale.TRAINER_WORKOUT.TEXT_WP_SECTION_ERROR_DESCRIPTION}
        retryLabel={hiLocale.TRAINER_WORKOUT.TEXT_RETRY}
      >
        <FlakyChild />
      </TrainerCoachingWorkoutPlansSectionErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(hiLocale.TRAINER_WORKOUT.TEXT_WP_SECTION_ERROR_TITLE);
    shouldThrow = false;
    await user.click(screen.getByRole('button', { name: hiLocale.TRAINER_WORKOUT.TEXT_RETRY }));
    expect(screen.getByText('Recovered workout section')).toBeInTheDocument();
  });

  it('renders workout plans cleanly in Hindi with MSW fixtures', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <TrainerCoachingWorkoutPlansMain />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Full Body Fundamentals')).toBeInTheDocument();
      expect(screen.getByText(hiLocale.TRAINER_WORKOUT.TEXT_WORKOUT_PLANS)).toBeInTheDocument();
    });
  }, 15000);
});
