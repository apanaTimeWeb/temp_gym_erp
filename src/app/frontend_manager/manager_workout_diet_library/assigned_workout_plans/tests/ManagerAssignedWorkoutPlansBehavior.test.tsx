// RESPONSIBILITY: Verifies live-like MSW behavioral flows for Assigned Workout Plans (load, 500 error recovery, and empty state).
import { HttpResponse, http } from 'msw';
import { StatusCodes } from 'http-status-codes';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => false, user: { id: 'mgr-1', tenantId: 'gym-1', branchId: null } }),
}));
import AssignedWorkoutPlansMain from '@/app/frontend_manager/manager_workout_diet_library/assigned_workout_plans/components/ManagerAssignedWorkoutPlansMain';
import { MANAGER_WORKOUT_PLANS_API } from '@/app/frontend_manager/manager_workout_diet_library/assigned_workout_plans/config/manager_workout_diet_library_assigned_workout_plans.url_config';
import { managerWorkoutHandlers, resetManagerAssignedWorkoutPlansMockState } from '@/app/frontend_manager/manager_workout_diet_library/assigned_workout_plans/mocks/handlers/ManagerAssignedWorkoutPlansMockHandlers';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  managerMswServer.use(...managerWorkoutHandlers);
  resetManagerAssignedWorkoutPlansMockState();
});
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('AssignedWorkoutPlansMain behavioral flows', () => {
  it('renders assigned workout plan rows from live API envelope', async () => {
    render(
      <ManagerMocksTestProviders>
        <AssignedWorkoutPlansMain />
      </ManagerMocksTestProviders>,
    );

    expect(await screen.findByTestId('manager-assigned-workout-plans-row-wa-1')).toBeInTheDocument();
    expect(screen.getByText('Amit Sharma')).toBeInTheDocument();
    expect(screen.getByText('Beginner Weight Loss')).toBeInTheDocument();
  });

  it('surfaces backend 500 error and recovers cleanly to empty state on Retry', async () => {
    const user = userEvent.setup();
    let shouldFail = true;

    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_WORKOUT_PLANS_API.ASSIGNMENTS), () => {
        if (shouldFail) {
          return HttpResponse.json(
            { success: false, message: 'Assignments service unavailable', data: null, errorCode: 'SERVER_ERROR', statusCode: StatusCodes.INTERNAL_SERVER_ERROR, requestId: crypto.randomUUID() },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return HttpResponse.json({
          success: true,
          message: 'Assignments fetched',
          data: [],
          requestId: crypto.randomUUID(),
        });
      }),
    );

    render(
      <ManagerMocksTestProviders>
        <AssignedWorkoutPlansMain />
      </ManagerMocksTestProviders>,
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('Assignments service unavailable');
    shouldFail = false;
    await user.click(screen.getByTestId('manager-assigned-workout-plans-retry'));
    expect(await screen.findByTestId('manager-assigned-workout-plans-empty-state')).toBeInTheDocument();
  });
});
