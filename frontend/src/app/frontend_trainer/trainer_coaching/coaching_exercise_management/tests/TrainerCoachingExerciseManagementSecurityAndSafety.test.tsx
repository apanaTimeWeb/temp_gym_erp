import '@testing-library/jest-dom/vitest';
import type { ReactNode } from 'react';
import { StatusCodes } from 'http-status-codes';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { TrainerWorkoutApiError } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/api/TrainerCoachingExerciseManagementApi';
import TrainerCoachingExerciseManagementMain from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/components/TrainerCoachingExerciseManagementMain';
import TrainerCoachingExerciseManagementQuickViewModal from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/components/TrainerCoachingExerciseManagementQuickViewModal';
import TrainerCoachingExerciseManagementSectionErrorBoundary from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/components/TrainerCoachingExerciseManagementSectionErrorBoundary';
import {
  resetTrainerCoachingExerciseManagementMocks,
  trainerCoachingExerciseManagementMockHandlers,
} from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/mocks/handlers/TrainerCoachingExerciseManagementMockHandlers';
import { TrainerWorkoutCreateExerciseSchema } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/schemas/TrainerCoachingExerciseManagementDomainSchemas';
import { resolveExerciseQueryScope } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/utils/TrainerCoachingExerciseManagementQueryScope';
import { TrainerInfrastructureUserSafeError } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/utils/TrainerCoachingExerciseManagementTrainerInfrastructureUserSafeError';
import { isSafeHttpUrl } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/utils/TrainerCoachingExerciseManagementUrlSafety';
import enMessages from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/locales/trainer_coaching_exercise_management_en.json';
import hiMessages from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/locales/trainer_coaching_exercise_management_hi.json';

const localeState = vi.hoisted(() => ({ current: 'en' as 'en' | 'hi', search: '' }));

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode } & Record<string, unknown>) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/frontend_trainer/trainer_coaching/coaching_exercise_management',
  useSearchParams: () => new URLSearchParams(localeState.search),
}));
vi.mock('next-intl', () => ({
  useLocale: () => localeState.current,
  useTranslations: (ns?: string) => (key: string, values?: Record<string, string | number>) => {
    const bundle = localeState.current === 'hi' ? hiMessages : enMessages;
    const dict = (ns && ns in bundle
      ? bundle[ns as keyof typeof bundle]
      : bundle.TRAINER_WORKOUT) as Record<string, string>;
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
  ...trainerCoachingExerciseManagementMockHandlers,
];

const server = setupServer(...defaultHandlers);
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers(...defaultHandlers);
  resetTrainerCoachingExerciseManagementMocks();
  localeState.current = 'en';
  localeState.search = '';
});
afterAll(() => server.close());

describe('coaching_exercise_management security and safety regressions', () => {
  it('suppresses raw Error messages and surfaces only typed domain API messages', () => {
    const fallback = 'Safe fallback';
    expect(TrainerInfrastructureUserSafeError(new Error('TypeError: internal failure'), fallback)).toBe(fallback);
    expect(TrainerInfrastructureUserSafeError(new Error('Network down'), fallback)).toBe(fallback);
    expect(
      TrainerInfrastructureUserSafeError(
        new TrainerWorkoutApiError('Exercise name already exists.', 'DUPLICATE_NAME', StatusCodes.CONFLICT),
        fallback,
      ),
    ).toBe('Exercise name already exists.');
  });

  it('allows only http(s) URLs and hides unsafe videoUrl links in QuickViewModal', () => {
    expect(isSafeHttpUrl('https://youtube.com/watch?v=123')).toBe(true);
    expect(isSafeHttpUrl('http://example.com/demo.mp4')).toBe(true);
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl('data:text/html,<script>alert(1)</script>')).toBe(false);

    render(
      <TrainerCoachingExerciseManagementQuickViewModal
        exercise={{
          id: 'ex-unsafe',
          name: 'Unsafe Video Exercise',
          difficulty: 'Beginner',
          isActive: true,
          videoUrl: 'javascript:alert(1)',
        }}
        onClose={vi.fn()}
        onEdit={vi.fn()}
      />,
    );
    expect(screen.getByText('Unsafe Video Exercise')).toBeInTheDocument();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('returns deterministic tenant/branch/user fallback slots for query scope', () => {
    expect(resolveExerciseQueryScope()).toEqual({
      tenantId: 'no-tenant',
      branchId: 'all',
      userId: 'anon',
    });
  });

  it('enforces DB-aligned max length bounds in TrainerWorkoutCreateExerciseSchema', () => {
    const result = TrainerWorkoutCreateExerciseSchema.safeParse({
      name: 'a'.repeat(121),
      muscle: 'b'.repeat(65),
      category: 'c'.repeat(65),
      muscleGroup: Array.from({ length: 21 }, (_, i) => `m${i}`),
      difficulty: 'Beginner',
      instructions: 'd'.repeat(1001),
      videoUrl: `https://example.com/${'x'.repeat(500)}`,
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const codes = result.error.issues.map((issue) => issue.message);
      expect(codes).toContain('ERR_NAME_MAX');
      expect(codes).toContain('ERR_MUSCLE_MAX');
      expect(codes).toContain('ERR_INSTRUCTIONS_MAX');
      expect(codes).toContain('ERR_MEDIA_URL_MAX');
      expect(result.error.issues.some((i) => i.path[0] === 'category')).toBe(true);
      expect(result.error.issues.some((i) => i.path[0] === 'muscleGroup')).toBe(true);
    }
  });

  it('isolates render errors in SectionErrorBoundary and recovers via Retry', () => {
    let shouldThrow = true;
    const Faulty = () => {
      if (shouldThrow) throw new Error('boom-secret-stack');
      return <div>Recovered exercise section</div>;
    };
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <TrainerCoachingExerciseManagementSectionErrorBoundary
        sectionName="exercise-list"
        title="Section unavailable"
        description="Please retry."
        retryLabel="Retry"
        onRetry={() => { shouldThrow = false; }}
      >
        <Faulty />
      </TrainerCoachingExerciseManagementSectionErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Section unavailable');
    expect(screen.getByRole('alert')).not.toHaveTextContent('boom-secret-stack');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(screen.getByText('Recovered exercise section')).toBeInTheDocument();
    errorSpy.mockRestore();
  });

  it('renders localized Hindi headings and exercise rows with MSW data', async () => {
    localeState.current = 'hi';
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <TrainerCoachingExerciseManagementMain />
      </QueryClientProvider>,
    );
    expect(await screen.findByRole('heading', { name: hiMessages.TRAINER_WORKOUT.TEXT_EXERCISES })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getAllByText('Leg Press').length).toBeGreaterThan(0);
    });
  });
});
