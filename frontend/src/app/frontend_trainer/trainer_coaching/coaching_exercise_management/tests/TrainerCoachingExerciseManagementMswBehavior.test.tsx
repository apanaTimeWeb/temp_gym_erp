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

  it('reuses identical UUIDv4 Idempotency-Key on retry and rotates when payload is edited after failure', async () => {
    const postKeys: string[] = [];
    const postUrls: string[] = [];
    let attempt = 0;

    server.use(
      http.post('*/api/v1/trainer/trainer_workout/exercises', async ({ request }) => {
        attempt += 1;
        postUrls.push(request.url);
        postKeys.push(request.headers.get('Idempotency-Key') ?? '');
        if (attempt <= 2) {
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
        return HttpResponse.json(
          {
            success: true,
            requestId: crypto.randomUUID(),
            message: 'Exercise created.',
            data: {
              id: 'ex-retry-1',
              name: 'Cable Face Pull V2',
              category: 'Shoulders',
              muscleGroup: ['Shoulders'],
              equipment: 'Cables',
              difficulty: 'Beginner',
              isActive: true,
            },
          },
          { status: StatusCodes.CREATED },
        );
      }),
    );

    renderExercises();
    await screen.findAllByText('Leg Press');

    fireEvent.click(screen.getByTestId('trainer-coaching_exercise_management-add'));
    fireEvent.change(screen.getByLabelText('Exercise Name *'), { target: { value: 'Cable Face Pull' } });
    fireEvent.change(screen.getByLabelText('Primary Muscle *'), { target: { value: 'Shoulders' } });
    fireEvent.click(screen.getByTestId('trainer_workout-trainerworkoutexercisemodal-button_10'));

    await waitFor(() => expect(postKeys).toHaveLength(1));
    // Identical retry -> same UUIDv4 key
    fireEvent.click(screen.getByTestId('trainer_workout-trainerworkoutexercisemodal-button_10'));
    await waitFor(() => expect(postKeys).toHaveLength(2));
    expect(postKeys[0]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    expect(postKeys[1]).toBe(postKeys[0]);
    expect(postUrls[0]).toContain('/api/v1/trainer/trainer_workout/exercises');

    // Edited retry -> rotated UUIDv4 key to prevent 409 payload mismatch
    fireEvent.change(screen.getByLabelText('Exercise Name *'), { target: { value: 'Cable Face Pull V2' } });
    fireEvent.click(screen.getByTestId('trainer_workout-trainerworkoutexercisemodal-button_10'));
    await waitFor(() => expect(screen.queryByTestId('trainer_workout-trainerworkoutexercisemodal-form_2')).toBeNull());
    expect(postKeys).toHaveLength(3);
    expect(postKeys[2]).not.toBe(postKeys[1]);
    expect(postKeys[2]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  });

  it('returns 201 on create, X-Cache replay hit on identical retry, 409 on mismatch, and 400 on invalid DTO', async () => {
    const bad = await fetch('http://localhost/api/v1/trainer/trainer_workout/exercises', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() },
      body: JSON.stringify({ name: 'A', muscle: 'x', difficulty: 'Beginner' }),
    });
    expect(bad.status).toBe(StatusCodes.BAD_REQUEST);
    const badBody = (await bad.json()) as { errorCode: string };
    expect(badBody.errorCode).toBe('VALIDATION.DTO.FAILED');

    const key = crypto.randomUUID();
    const payload = { name: 'Incline Press', muscle: 'Chest', category: 'Strength', difficulty: 'Beginner' };
    const first = await fetch('http://localhost/api/v1/trainer/trainer_workout/exercises', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
      body: JSON.stringify(payload),
    });
    expect(first.status).toBe(StatusCodes.CREATED);

    const replay = await fetch('http://localhost/api/v1/trainer/trainer_workout/exercises', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
      body: JSON.stringify(payload),
    });
    expect(replay.status).toBe(StatusCodes.CREATED);
    expect(replay.headers.get('X-Cache')).toBe('IDEMPOTENCY_HIT');

    const conflict = await fetch('http://localhost/api/v1/trainer/trainer_workout/exercises', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
      body: JSON.stringify({ ...payload, name: 'Different Exercise' }),
    });
    expect(conflict.status).toBe(StatusCodes.CONFLICT);
    const conflictBody = (await conflict.json()) as { errorCode: string };
    expect(conflictBody.errorCode).toBe('IDEMPOTENCY.KEY.PAYLOAD_MISMATCH');
  });
});
