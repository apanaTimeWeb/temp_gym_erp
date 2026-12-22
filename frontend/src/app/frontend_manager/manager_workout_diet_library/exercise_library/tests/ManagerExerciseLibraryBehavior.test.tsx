// RESPONSIBILITY: Verifies live-like MSW behavioral flows for Exercise Library (load, 500 error recovery, Clear Filters, and Add Exercise Idempotency-Key retry).
import { StatusCodes } from 'http-status-codes';
import { HttpResponse, http } from 'msw';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => false,
    user: { id: 'mgr-1', tenantId: 'gym-a', activeTenantId: 'gym-a' },
  }),
}));
import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import ExerciseLibraryMain from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/components/ManagerExerciseLibraryMain';
import { MANAGER_WORKOUT_PLANS_API } from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/config/manager_workout_diet_library_exercise_library.url_config';
import { managerWorkoutHandlers, resetManagerExerciseLibraryMockState } from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/mocks/handlers/ManagerExerciseLibraryMockHandlers';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  managerMswServer.use(...managerWorkoutHandlers);
  resetManagerExerciseLibraryMockState();
});
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('ExerciseLibraryMain behavioral flows', () => {
  it('surfaces backend 500 error and recovers on Retry click', async () => {
    const user = userEvent.setup();
    let shouldFail = true;

    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_WORKOUT_PLANS_API.EXERCISES_BASE), () => {
        if (shouldFail) {
          return HttpResponse.json(
            { success: false, message: 'Exercise query failure', data: null, errorCode: 'SERVER_ERROR', statusCode: StatusCodes.INTERNAL_SERVER_ERROR, requestId: crypto.randomUUID() },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return HttpResponse.json({
          success: true,
          message: 'Exercises fetched',
          data: { exercises: [], total: 0 },
          requestId: crypto.randomUUID(),
        });
      }),
    );

    render(
      <ManagerMocksTestProviders>
        <ExerciseLibraryMain />
      </ManagerMocksTestProviders>,
    );

    expect(await screen.findByTestId('manager_exercise-library-error')).toHaveTextContent('Exercise query failure');
    shouldFail = false;
    await user.click(screen.getByTestId('manager_exercise-library-retry'));
    expect((await screen.findAllByTestId('manager-exercise-library-empty-state')).length).toBeGreaterThan(0);
  });

  it('supports Clear Filters recovery when search matches no exercises', async () => {
    const user = userEvent.setup();
    render(
      <ManagerMocksTestProviders>
        <ExerciseLibraryMain />
      </ManagerMocksTestProviders>,
    );

    expect(await screen.findByTestId('manager_exercise-library-row-ex1')).toBeInTheDocument();
    const searchInput = screen.getByTestId('manager_exercise-library-search');
    await user.type(searchInput, 'ZZZ-UNKNOWN-EXERCISE', { delay: 1 });

    const clearButtons = await screen.findAllByTestId('manager_exercise-library-empty-clear-filters');
    await user.click(clearButtons[0]!);

    expect(searchInput).toHaveValue('');
    expect(await screen.findByTestId('manager_exercise-library-row-ex1')).toBeInTheDocument();
  });

  it('reuses identical Idempotency-Key across retry of Add Exercise failure', async () => {
    const user = userEvent.setup();
    const capturedKeys: string[] = [];
    let attempt = 0;

    managerMswServer.use(
      http.post(ManagerInfrastructureMockApiUrl(MANAGER_WORKOUT_PLANS_API.EXERCISES_BASE), async ({ request }) => {
        attempt += 1;
        capturedKeys.push(request.headers.get('Idempotency-Key') ?? '');
        if (attempt === 1) {
          return HttpResponse.json(
            { success: false, message: 'Temporary exercise save error', data: null, errorCode: 'SERVER_ERROR', statusCode: StatusCodes.INTERNAL_SERVER_ERROR, requestId: crypto.randomUUID() },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        const body = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          success: true,
          message: 'Exercise created',
          data: {
            id: 'ex-901',
            name: String(body.name ?? 'Incline Press'),
            muscleGroup: Array.isArray(body.muscleGroup) ? body.muscleGroup.map(String) : ['Chest'],
            equipment: String(body.equipment ?? 'Barbell'),
            difficulty: String(body.difficulty ?? 'BEGINNER'),
          },
          requestId: crypto.randomUUID(),
        });
      }),
    );

    render(
      <ManagerMocksTestProviders>
        <ExerciseLibraryMain />
      </ManagerMocksTestProviders>,
    );

    await user.click(await screen.findByTestId('manager_exercise-library-add-exercise'));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();

    await user.type(screen.getByTestId('manager_workout-manager-workout-exercise-modal-manager-workout-exercise-name'), 'Incline Press');
    await user.type(screen.getByTestId('manager_workout-manager-workout-exercise-modal-manager-workout-exercise-muscle'), 'Chest');

    const submitBtn = screen.getByTestId('manager_workout-manager-workout-exercise-modal-button-submit');
    await user.click(submitBtn);
    expect(await screen.findByText('Temporary exercise save error')).toBeInTheDocument();

    await user.click(submitBtn);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    expect(capturedKeys).toHaveLength(2);
    expect(capturedKeys[0].length).toBeGreaterThan(0);
    expect(capturedKeys[0]).toBe(capturedKeys[1]);
  });
});
