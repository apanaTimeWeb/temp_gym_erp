import '@testing-library/jest-dom/vitest';
import type { ReactNode } from 'react';
import { StatusCodes } from 'http-status-codes';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import TrainerCoachingExerciseManagementMain from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/components/TrainerCoachingExerciseManagementMain';
import {
  resetTrainerCoachingExerciseManagementMocks,
  trainerCoachingExerciseManagementMockHandlers,
} from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/mocks/handlers/TrainerCoachingExerciseManagementMockHandlers';
import enMessages from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/locales/trainer_coaching_exercise_management_en.json';

const navigationState = vi.hoisted(() => ({
  search: '',
  push: vi.fn((nextUrl: string) => {
    const idx = nextUrl.indexOf('?');
    navigationState.search = idx >= 0 ? nextUrl.slice(idx + 1) : '';
  }),
  replace: vi.fn((nextUrl: string) => {
    const idx = nextUrl.indexOf('?');
    navigationState.search = idx >= 0 ? nextUrl.slice(idx + 1) : '';
  }),
}));

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode } & Record<string, unknown>) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: navigationState.push, replace: navigationState.replace }),
  usePathname: () => '/frontend_trainer/trainer_coaching/coaching_exercise_management',
  useSearchParams: () => new URLSearchParams(navigationState.search),
}));
vi.mock('next-intl', () => ({
  useLocale: () => 'en',
  useTranslations: (ns?: string) => (key: string, values?: Record<string, string | number>) => {
    const dict = (ns && ns in enMessages
      ? enMessages[ns as keyof typeof enMessages]
      : enMessages.TRAINER_WORKOUT) as Record<string, string>;
    let text = dict[key] ?? key;
    if (values) {
      for (const [k, v] of Object.entries(values)) {
        text = text.replace(`{${k}}`, String(v));
      }
    }
    return text;
  },
}));

const server = setupServer(...trainerCoachingExerciseManagementMockHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  resetTrainerCoachingExerciseManagementMocks();
  navigationState.search = '';
  navigationState.push.mockClear();
  navigationState.replace.mockClear();
});
afterAll(() => server.close());

function renderExercises() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <TrainerCoachingExerciseManagementMain />
    </QueryClientProvider>,
  );
}

describe('coaching_exercise_management MSW behavior', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads exercises, creates an exercise, inspects quick view, and deletes with Type-to-Confirm', async () => {
    const mutations: { method: string; key: string }[] = [];
    server.events.on('request:start', ({ request }) => {
      if (request.method !== 'GET') {
        mutations.push({ method: request.method, key: request.headers.get('Idempotency-Key') ?? '' });
      }
    });

    renderExercises();
    expect((await screen.findAllByText('Leg Press')).length).toBeGreaterThan(0);

    // Open Add Exercise modal and submit new entry
    fireEvent.click(screen.getByTestId('trainer-coaching_exercise_management-add'));
    fireEvent.change(screen.getByLabelText('Exercise Name *'), {
      target: { value: 'Incline Dumbbell Press' },
    });
    fireEvent.change(screen.getByLabelText('Primary Muscle *'), {
      target: { value: 'Chest' },
    });
    fireEvent.click(screen.getByTestId('trainer_workout-trainerworkoutexercisemodal-button_10'));

    expect((await screen.findAllByText('Incline Dumbbell Press')).length).toBeGreaterThan(0);
    expect(mutations[0]).toMatchObject({ method: 'POST' });
    expect(mutations[0]!.key).not.toBe('');

    // Open QuickView modal then close
    fireEvent.click(screen.getByTestId('trainer_workout-exercise-table-view-exercise-1'));
    expect(await screen.findByTestId('trainer_workout-exercise-quick-view-modal')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close modal' }));

    // Delete newly created exercise with Type-to-Confirm
    fireEvent.click(screen.getByTestId('trainer_workout-exercise-table-delete-exercise-1'));
    const confirmInput = await screen.findByTestId('trainer_infrastructure-trainerinfrastructureconfirmmodal-input_3');
    fireEvent.change(confirmInput, { target: { value: 'DELETE EXERCISE' } });
    fireEvent.click(screen.getByTestId('trainer_infrastructure-trainerinfrastructureconfirmmodal-button_5'));

    await waitFor(() => {
      expect(screen.queryByText('Incline Dumbbell Press')).not.toBeInTheDocument();
    });
    expect(mutations.some((m) => m.method === 'DELETE' && m.key.length > 0)).toBe(true);
  });

  it('reuses identical Idempotency-Key on retry when exercise creation fails then succeeds', async () => {
    const postKeys: string[] = [];
    let attempt = 0;

    server.use(
      http.post('*/trainer/trainer_workout/exercises', async ({ request }) => {
        attempt += 1;
        postKeys.push(request.headers.get('Idempotency-Key') ?? '');
        if (attempt === 1) {
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              message: 'Exercise service timeout.',
              data: null,
              error: 'Internal Server Error',
              errorCode: 'MOCK_HTTP_500',
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
            },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Exercise created.',
          data: {
            id: 'ex-retry-1',
            name: 'Cable Face Pull',
            category: 'Shoulders',
            muscleGroup: ['Shoulders'],
            equipment: 'Cables',
            difficulty: 'Beginner',
            isActive: true,
          },
        });
      }),
    );

    renderExercises();
    await screen.findAllByText('Leg Press');

    fireEvent.click(screen.getByTestId('trainer-coaching_exercise_management-add'));
    fireEvent.change(screen.getByLabelText('Exercise Name *'), { target: { value: 'Cable Face Pull' } });
    fireEvent.change(screen.getByLabelText('Primary Muscle *'), { target: { value: 'Shoulders' } });
    fireEvent.click(screen.getByTestId('trainer_workout-trainerworkoutexercisemodal-button_10'));

    await waitFor(() => expect(postKeys).toHaveLength(1));
    fireEvent.click(screen.getByTestId('trainer_workout-trainerworkoutexercisemodal-button_10'));
    await waitFor(() => expect(screen.queryByTestId('trainer_workout-trainerworkoutexercisemodal-form_2')).toBeNull());
    expect(postKeys).toHaveLength(2);
    expect(postKeys[1]).toBe(postKeys[0]);
  });
});
