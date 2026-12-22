// RESPONSIBILITY: Renders or orchestrates the owning Manager feature UI; API transport and business rules remain in module-owned hooks/services.
import { MANAGER_LIBRARY_DIET_PLANS_API } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/config/manager_library_diet_plans.url_config';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { beforeAll, afterAll, afterEach, describe, expect, it, vi } from 'vitest';

import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => false,
    user: { id: 'mgr-1', tenantId: 'gym-a', activeTenantId: 'gym-a' },
  }),
}));
import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';



import ManagerLibraryDietPlansMain from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/components/ManagerLibraryDietPlansMain';
import { resetManagerLibraryDietPlansMockState } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/mocks/handlers/ManagerLibraryDietPlansMockHandlers';


beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
afterEach(() => { managerMswServer.resetHandlers(); resetManagerLibraryDietPlansMockState(); });
afterAll(() => managerMswServer.close());

describe('Manager Library user-visible flows', () => {
  it('switches between Diet Plans and Exercises and renders API-backed records', async () => {
    const user = userEvent.setup();
    render(<ManagerMocksTestProviders><ManagerLibraryDietPlansMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('Diet Plans')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Exercises' }));
    expect(await screen.findByText('Bench Press')).toBeInTheDocument();
    expect(screen.getByText('Chest, Triceps, Shoulders')).toBeInTheDocument();
  });

  it('search changes the rendered exercise result set through the feature query path', async () => {
    const user = userEvent.setup();
    render(<ManagerMocksTestProviders><ManagerLibraryDietPlansMain /></ManagerMocksTestProviders>);
    await user.click(screen.getByRole('tab', { name: 'Exercises' }));
    const search = screen.getByRole('searchbox', { name: 'Search exercises' });
    await user.type(search, 'Squat');
    expect(await screen.findByText('Squat')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText('Bench Press')).not.toBeInTheDocument());
  });

  it('opens exercise creation and blocks invalid submission', async () => {
    const user = userEvent.setup();
    render(<ManagerMocksTestProviders><ManagerLibraryDietPlansMain /></ManagerMocksTestProviders>);
    await user.click(screen.getByRole('tab', { name: 'Exercises' }));
    await user.click(await screen.findByRole('button', { name: /Add exercise/i }));
    const dialog = await screen.findByRole('dialog', { name: /Add Exercise/i });
    expect(dialog).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: /Add Exercise/i }));
    expect(await screen.findByText('Exercise name is required')).toBeInTheDocument();
  });

  it('renders a real query error with a retry affordance', async () => {
    managerMswServer.use(http.get(ManagerInfrastructureMockApiUrl(MANAGER_LIBRARY_DIET_PLANS_API.DIET_PLANS_BASE), () => HttpResponse.json({ success: false, message: 'Library temporarily unavailable', data: null, errorCode: 'INTERNAL_ERROR', statusCode: StatusCodes.INTERNAL_SERVER_ERROR, requestId: crypto.randomUUID() }, { status: StatusCodes.INTERNAL_SERVER_ERROR })));
    render(<ManagerMocksTestProviders><ManagerLibraryDietPlansMain /></ManagerMocksTestProviders>);
    expect(await screen.findByRole('alert')).toHaveTextContent(/Library temporarily unavailable|Unable to complete/i);
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });

  it('supports Clear Filters recovery when diet search returns no results', async () => {
    const user = userEvent.setup();
    render(<ManagerMocksTestProviders><ManagerLibraryDietPlansMain /></ManagerMocksTestProviders>);

    expect(await screen.findByText('Lean Weight Loss')).toBeInTheDocument();
    const searchInput = screen.getByRole('searchbox', { name: /Search diet plans/i });
    await user.type(searchInput, 'ZZZ-NON-EXISTENT-DIET');

    const clearBtn = await screen.findByTestId('manager_library-empty-clear-filters');
    await user.click(clearBtn);

    expect(searchInput).toHaveValue('');
    expect(await screen.findByText('Lean Weight Loss')).toBeInTheDocument();
  });

  it('reuses identical Idempotency-Key across retry of Diet Plan creation failure', async () => {
    const user = userEvent.setup();
    const capturedKeys: string[] = [];
    let attempt = 0;

    managerMswServer.use(
      http.post(ManagerInfrastructureMockApiUrl(MANAGER_LIBRARY_DIET_PLANS_API.DIET_PLANS_BASE), async ({ request }) => {
        attempt += 1;
        capturedKeys.push(request.headers.get('Idempotency-Key') ?? '');
        if (attempt === 1) {
          return HttpResponse.json(
            { success: false, message: 'Diet service temporary failure', data: null, errorCode: 'SERVER_ERROR', statusCode: StatusCodes.INTERNAL_SERVER_ERROR, requestId: crypto.randomUUID() },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        const body = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          success: true,
          message: 'Diet plan created successfully',
          data: {
            id: 'dp-901',
            name: String(body.name ?? 'Lean Cut'),
            goal: String(body.goal ?? 'Weight Loss'),
            calories: Number(body.calories ?? 2000),
            protein: Number(body.protein ?? 150),
            carbs: Number(body.carbs ?? 200),
            fats: Number(body.fats ?? 60),
            meals: Array.isArray(body.meals) ? body.meals.map(String) : ['Meal 1'],
            isActive: true,
          },
          requestId: crypto.randomUUID(),
        });
      }),
    );

    render(<ManagerMocksTestProviders><ManagerLibraryDietPlansMain /></ManagerMocksTestProviders>);
    await user.click(await screen.findByTestId('manager_library-manager-library-tabs-is-diet'));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();

    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByTestId('manager_library-manager-library-diet-modal-manager-library-diet-name'), 'Lean Cut');
    const submitBtn = within(dialog).getByTestId('manager_library-manager-library-diet-modal-button-submit');
    await user.click(submitBtn);
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Diet service temporary failure');

    await user.click(submitBtn);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    expect(capturedKeys).toHaveLength(2);
    expect(capturedKeys[0].length).toBeGreaterThan(0);
    expect(capturedKeys[0]).toBe(capturedKeys[1]);
  });
});
