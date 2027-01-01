import '@testing-library/jest-dom/vitest';
import type { ReactNode } from 'react';
import { StatusCodes } from 'http-status-codes';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { TrainerLibraryApiError } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/api/TrainerCoachingDietLibraryAndAssignmentsApi';
import TrainerLibraryAssignModal from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/components/TrainerCoachingDietLibraryAndAssignmentsAssignModal';
import TrainerLibraryLocalProviders from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/components/TrainerCoachingDietLibraryAndAssignmentsLocalProviders';
import TrainerLibraryMain from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/components/TrainerCoachingDietLibraryAndAssignmentsMain';
import TrainerCoachingDietLibraryAndAssignmentsSectionErrorBoundary from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/components/TrainerCoachingDietLibraryAndAssignmentsSectionErrorBoundary';
import {
  resetTrainerLibraryMockState,
  TrainerLibraryMockHandlers,
} from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/mocks/handlers/TrainerCoachingDietLibraryAndAssignmentsMockHandlers';
import { TrainerLibraryDietPlanFormSchema } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/schemas/TrainerCoachingDietLibraryAndAssignmentsDietFormSchema';
import { DIET_FORM_EMPTY_DEFAULTS } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/utils/TrainerCoachingDietLibraryAndAssignmentsDietFormDefaults';
import { resolveDietLibraryQueryScope } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/utils/TrainerCoachingDietLibraryAndAssignmentsQueryScope';
import { TrainerInfrastructureUserSafeError } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/utils/TrainerCoachingDietLibraryAndAssignmentsTrainerInfrastructureUserSafeError';
import enMessages from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/locales/coaching_diet_library_and_assignments_en.json';
import hiMessages from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/locales/coaching_diet_library_and_assignments_hi.json';

const localeState = vi.hoisted(() => ({ current: 'en' as 'en' | 'hi', search: '' }));

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode } & Record<string, unknown>) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => '/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments',
  useSearchParams: () => new URLSearchParams(localeState.search),
}));
vi.mock('next-intl', () => ({
  useLocale: () => localeState.current,
  useTranslations: (ns?: string) => (key: string, values?: Record<string, string | number>) => {
    const bundle = localeState.current === 'hi' ? hiMessages : enMessages;
    const dict = (ns && ns in bundle
      ? bundle[ns as keyof typeof bundle]
      : bundle.TRAINER_LIBRARY) as Record<string, string>;
    let text = dict[key] ?? key;
    if (values) {
      for (const [k, v] of Object.entries(values)) {
        text = text.replace(`{${k}}`, String(v));
      }
    }
    return text;
  },
}));

const defaultHandlers = [
  http.get('*/frontend_auth/auth/token', () =>
    HttpResponse.json({ authenticated: false, user: null }, { status: StatusCodes.UNAUTHORIZED }),
  ),
  ...TrainerLibraryMockHandlers,
];

const server = setupServer(...defaultHandlers);
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers(...defaultHandlers);
  resetTrainerLibraryMockState();
  localeState.current = 'en';
  localeState.search = '';
});
afterAll(() => server.close());

describe('coaching_diet_library_and_assignments security and safety regressions', () => {
  it('suppresses arbitrary raw Error messages and surfaces only typed domain API messages', () => {
    const fallback = 'Safe fallback';
    expect(TrainerInfrastructureUserSafeError(new Error('TypeError: secret internal failure'), fallback)).toBe(fallback);
    expect(TrainerInfrastructureUserSafeError(new Error('Connection refused'), fallback)).toBe(fallback);
    expect(
      TrainerInfrastructureUserSafeError(
        new TrainerLibraryApiError('Plan limit reached for this branch.', 'LIMIT_EXCEEDED', StatusCodes.UNPROCESSABLE_ENTITY),
        fallback,
      ),
    ).toBe('Plan limit reached for this branch.');
  });

  it('uses deterministic tenant/branch/user fallback slots in query scope', () => {
    expect(resolveDietLibraryQueryScope()).toEqual({
      tenantId: 'no-tenant',
      branchId: 'all',
      userId: 'anon',
    });
  });

  it('keeps create form defaults clean without fake demo meal copy and validates bounds via i18n keys', () => {
    expect(DIET_FORM_EMPTY_DEFAULTS.name).toBe('');
    expect(DIET_FORM_EMPTY_DEFAULTS.calories).toBe(0);
    expect(DIET_FORM_EMPTY_DEFAULTS.meals[0]?.items).toBe('');
    const result = TrainerLibraryDietPlanFormSchema.safeParse(DIET_FORM_EMPTY_DEFAULTS);
    expect(result.success).toBe(false);
    if (!result.success) {
      const codes = result.error.issues.map((issue) => issue.message);
      expect(codes).toContain('ERR_PLAN_NAME_MIN');
      expect(codes).toContain('ERR_CALORIES_MIN');
      expect(codes).toContain('ERR_MEAL_NAME_REQUIRED');
    }
  });

  it('keeps AssignModal submit clickable when empty and displays localized validation error', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <TrainerLibraryLocalProviders>
        <TrainerLibraryAssignModal
          isOpen
          plan={{ id: 'diet-001', name: 'Lean Plan', goal: 'Weight Loss', meals: [], isActive: true }}
          members={[{ id: 'm1', name: 'John Doe', assignedDietPlanId: null }]}
          isSaving={false}
          onClose={vi.fn()}
          onSubmit={onSubmit}
        />
      </TrainerLibraryLocalProviders>,
    );
    const assignBtn = screen.getByTestId('trainer_library-trainerlibraryassignmodal-button_4');
    expect(assignBtn).not.toBeDisabled();
    fireEvent.click(assignBtn);
    expect(await screen.findByText('Select at least one member')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('isolates render errors in SectionErrorBoundary and recovers via Retry', () => {
    let shouldThrow = true;
    const Faulty = () => {
      if (shouldThrow) throw new Error('boom-secret-stack');
      return <div>Recovered section</div>;
    };
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <TrainerCoachingDietLibraryAndAssignmentsSectionErrorBoundary
        sectionName="diet-grid"
        title="Section unavailable"
        description="Please retry."
        retryLabel="Retry"
        onRetry={() => { shouldThrow = false; }}
      >
        <Faulty />
      </TrainerCoachingDietLibraryAndAssignmentsSectionErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Section unavailable');
    expect(screen.getByRole('alert')).not.toHaveTextContent('boom-secret-stack');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(screen.getByText('Recovered section')).toBeInTheDocument();
    errorSpy.mockRestore();
  });

  it('renders localized Hindi headings and plan controls with MSW data', async () => {
    localeState.current = 'hi';
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <TrainerLibraryMain />
      </QueryClientProvider>,
    );
    expect(await screen.findByRole('heading', { name: hiMessages.TRAINER_LIBRARY.TEXT_DIET_PLANS })).toBeInTheDocument();
    expect(await screen.findByText('Lean Protein Plan')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: hiMessages.TRAINER_LIBRARY.TEXT_CREATE_DIET_PLAN })).toBeInTheDocument();
    });
  });

  it('enforces backend DTO/DB bounds in Zod schema (description, goal, integer macros, meals, meal text)', () => {
    const base = {
      name: 'Valid Plan',
      goal: 'Weight Loss',
      calories: 2000,
      protein: 150,
      carbs: 200,
      fats: 60,
      description: 'Valid description',
      meals: [{ name: 'Meal 1', time: '08:00', items: 'Oats', description: 'Notes' }],
    };

    const badDesc = TrainerLibraryDietPlanFormSchema.safeParse({ ...base, description: 'a'.repeat(301) });
    expect(badDesc.success).toBe(false);
    expect(badDesc.error?.issues.map((i) => i.message)).toContain('ERR_DESCRIPTION_MAX');

    const badGoal = TrainerLibraryDietPlanFormSchema.safeParse({ ...base, goal: 'g'.repeat(61) });
    expect(badGoal.success).toBe(false);
    expect(badGoal.error?.issues.map((i) => i.message)).toContain('ERR_GOAL_MAX');

    const badFloat = TrainerLibraryDietPlanFormSchema.safeParse({ ...base, calories: 2000.5 });
    expect(badFloat.success).toBe(false);
    expect(badFloat.error?.issues.map((i) => i.message)).toContain('ERR_WHOLE_NUMBER');

    const badMeals = TrainerLibraryDietPlanFormSchema.safeParse({
      ...base,
      meals: Array.from({ length: 31 }, (_, i) => ({ name: `Meal ${i + 1}` })),
    });
    expect(badMeals.success).toBe(false);
    expect(badMeals.error?.issues.map((i) => i.message)).toContain('ERR_MEALS_MAX');

    const badMealItems = TrainerLibraryDietPlanFormSchema.safeParse({
      ...base,
      meals: [{ name: 'x'.repeat(101), items: 'y'.repeat(201), description: 'z'.repeat(201) }],
    });
    expect(badMealItems.success).toBe(false);
    const mealCodes = badMealItems.error?.issues.map((i) => i.message) ?? [];
    expect(mealCodes).toContain('ERR_MEAL_NAME_MAX');
    expect(mealCodes).toContain('ERR_MEAL_ITEMS_MAX');
    expect(mealCodes).toContain('ERR_MEAL_NOTES_MAX');
  });
});
