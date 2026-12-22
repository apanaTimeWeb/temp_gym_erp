import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { useState, type ReactNode } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => false,
    user: { id: 'mgr-1', tenantId: 'gym-a', activeTenantId: 'gym-a' },
  }),
}));

import { ManagerConfirmProvider } from '@/components/ui/manager_confirm_provider/ManagerConfirmProvider';

import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';

import WorkoutPlanManagementMain from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/components/ManagerWorkoutPlanManagementMain';
import { MANAGER_WORKOUT_PLANS_API } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/config/manager_workout_diet_library_workout_plan_management.url_config';
import enMessages from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/locales/manager_workout_plans_en.json';
import {
  managerWorkoutHandlers,
  resetManagerWorkoutPlanManagementMockState,
} from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/mocks/handlers/ManagerWorkoutPlanManagementMockHandlers';
import { useManagerWorkoutPlansUiStore } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/state/useManagerWorkoutPlansUiStore';

const server = setupServer(...managerWorkoutHandlers);

function TestApp({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: false, refetchOnWindowFocus: false },
          mutations: { retry: false },
        },
      }),
  );

  return (
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <ManagerConfirmProvider>{children}</ManagerConfirmProvider>
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  resetManagerWorkoutPlanManagementMockState();
  useManagerWorkoutPlansUiStore.setState({ showWkModal: false, editWkId: null });
});
afterAll(() => server.close());

beforeEach(() => {
  resetManagerWorkoutPlanManagementMockState();
});

describe('workout_plan_management live MSW behavioral contract', () => {
  it('loads live plans and recovers from HTTP 500 via Retry', async () => {
    let shouldFail = true;
    server.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_WORKOUT_PLANS_API.WORKOUTS_BASE), () => {
        if (shouldFail) {
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              errorCode: 'INTERNAL_SERVER_ERROR',
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
              message: 'Workout service temporarily unavailable',
              data: null,
            },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return undefined;
      }),
    );

    render(<WorkoutPlanManagementMain />, { wrapper: TestApp });

    const retryBtn = await screen.findByRole('button', { name: 'Try Again' });
    expect(screen.getByRole('alert')).toHaveTextContent('Workout service temporarily unavailable');

    shouldFail = false;
    fireEvent.click(retryBtn);
    await waitFor(() => {
      expect(screen.getByText('Beginner Full Body')).toBeInTheDocument();
    });
  });

  it('supports empty filter state recovery via Clear Filters', async () => {
    render(<WorkoutPlanManagementMain />, { wrapper: TestApp });
    await screen.findByText('Beginner Full Body');

    const searchInput = screen.getByTestId('manager_workout-manager-workout-toolbar-input-value');
    fireEvent.change(searchInput, { target: { value: 'nonexistent-plan-xyz' } });

    const clearEmptyBtn = await screen.findByTestId(
      'manager_workout-workout-plans-empty-clear-filters',
      {},
      { timeout: 3000 },
    );
    fireEvent.click(clearEmptyBtn);

    await waitFor(() => {
      expect(screen.getByText('Beginner Full Body')).toBeInTheDocument();
    });
  });

  it('validates modal fields cleanly and reuses Idempotency-Key across identical save retries', async () => {
    const seenKeys: string[] = [];
    let failPost = true;
    server.use(
      http.post(ManagerInfrastructureMockApiUrl(MANAGER_WORKOUT_PLANS_API.WORKOUTS_BASE), ({ request }) => {
        seenKeys.push(request.headers.get('Idempotency-Key') ?? '');
        if (failPost) {
          failPost = false;
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              errorCode: 'SERVICE_UNAVAILABLE',
              statusCode: StatusCodes.SERVICE_UNAVAILABLE,
              message: 'Transient save error',
              data: null,
            },
            { status: StatusCodes.SERVICE_UNAVAILABLE },
          );
        }
        return undefined;
      }),
    );

    render(<WorkoutPlanManagementMain />, { wrapper: TestApp });
    await screen.findByText('Beginner Full Body');

    fireEvent.click(screen.getByTestId('manager_workout-manager-workout-toolbar-tab'));
    fireEvent.click(screen.getByTestId('manager_workout-manager-workout-modal-button-submit'));

    await waitFor(() => {
      expect(screen.getAllByRole('alert').length).toBeGreaterThanOrEqual(4);
    });

    fireEvent.change(screen.getByTestId('manager_workout-manager-workout-modal-manager-workout-name'), {
      target: { value: 'Power Block A' },
    });
    fireEvent.change(screen.getByTestId('manager_workout-manager-workout-modal-manager-workout-days'), {
      target: { value: '4' },
    });
    fireEvent.change(screen.getByTestId('manager_workout-manager-workout-modal-manager-workout-exercises'), {
      target: { value: '8' },
    });
    fireEvent.change(screen.getByTestId('manager_workout-manager-workout-modal-manager-workout-focus'), {
      target: { value: 'Strength' },
    });
    fireEvent.change(screen.getByTestId('manager_workout-manager-workout-modal-manager-workout-duration'), {
      target: { value: '60 min' },
    });

    fireEvent.click(screen.getByTestId('manager_workout-manager-workout-modal-button-submit'));
    await waitFor(() => {
      expect(seenKeys).toHaveLength(1);
    });
    await waitFor(() => {
      expect(screen.getByText('Transient save error')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('manager_workout-manager-workout-modal-button-submit'));
    await waitFor(() => {
      expect(seenKeys).toHaveLength(2);
    });
    expect(seenKeys[0]).toBeTruthy();
    expect(seenKeys[0]).toBe(seenKeys[1]);
    await waitFor(() => {
      expect(screen.getByText('Power Block A')).toBeInTheDocument();
    });
  });

  it('sends Idempotency-Key on confirmed workout deletion', async () => {
    const deleteHeaders: string[] = [];
    server.use(
      http.delete(ManagerInfrastructureMockApiUrl(`${MANAGER_WORKOUT_PLANS_API.WORKOUTS_BASE}/:id`), ({ request }) => {
        deleteHeaders.push(request.headers.get('Idempotency-Key') ?? '');
        return undefined;
      }),
    );

    render(<WorkoutPlanManagementMain />, { wrapper: TestApp });
    await screen.findByText('Beginner Full Body');

    fireEvent.click(screen.getByTestId('manager_workout-workout-managerworkoutplansgrid-button-delete-workout-plan-wk-101'));
    const confirmBtn = await screen.findByRole('button', { name: 'Delete' });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(deleteHeaders).toHaveLength(1);
      expect(deleteHeaders[0]).toBeTruthy();
      expect(screen.queryByText('Beginner Full Body')).not.toBeInTheDocument();
    });
  });
});
