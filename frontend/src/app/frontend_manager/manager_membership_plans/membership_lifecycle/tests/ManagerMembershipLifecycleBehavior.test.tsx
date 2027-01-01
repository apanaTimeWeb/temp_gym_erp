// RESPONSIBILITY: Renders or orchestrates the owning Manager feature UI; API transport and business rules remain in module-owned hooks/services.
import { MANAGER_MEMBERSHIP_LIFECYCLE_API } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/config/manager_membership_lifecycle.url_config';
import { act, render, screen, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { useRouter } from 'next/navigation';
import { http, HttpResponse } from 'msw';
import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';

import { MANAGER_HTTP_STATUS } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureHttpStatus';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';



import { ManagerMembershipLifecycleApi } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/api/manager_membership_lifecycle.api';
import ManagerMembershipLifecycleMain from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/components/ManagerMembershipLifecycleMain';
import { resetManagerMembershipLifecycleMockState } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/mocks/handlers/ManagerMembershipLifecycleMockHandlers';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
afterEach(() => { managerMswServer.resetHandlers(); resetManagerMembershipLifecycleMockState(); });
afterAll(() => managerMswServer.close());

describe('Manager Plans user-visible behavior', () => {
  it('renders the real feature UI against module MSW handlers', async () => {
    render(<ManagerMocksTestProviders><ManagerMembershipLifecycleMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('Membership / Plans')).toBeInTheDocument();
  });
  it('renders API-backed renewal data from the membership overview endpoint', async () => {
    function RouteDrivenPlans() {
      const router = useRouter();
      return (
        <>
          <button type="button" onClick={() => router.replace('/frontend_manager/manager_membership_plans/membership_lifecycle?view=MEMBERSHIP_RENEW')}>
            Navigate Renew
          </button>
          <ManagerMembershipLifecycleMain />
        </>
      );
    }
    render(<ManagerMocksTestProviders><RouteDrivenPlans /></ManagerMocksTestProviders>);
    act(() => {
      screen.getByRole('button', { name: 'Navigate Renew' }).click();
    });
    expect(await screen.findByText('Priya Singh')).toBeInTheDocument();
  });


  it('proves module MSW supplies non-placeholder API data', async () => {
    const response = await ManagerMembershipLifecycleApi.fetchPlans();
    expect(response.success).toBe(true);
    expect(response.data?.plans?.length ?? 0).toBeGreaterThan(0);
  });
it('renders the plans empty state from an MSW response', async () => {
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_MEMBERSHIP_LIFECYCLE_API.BASE), () => HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Empty result', data: { plans: [], total: 0 } }))
    );
    render(<ManagerMocksTestProviders><ManagerMembershipLifecycleMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('No plans available')).toBeInTheDocument();
  });

  it('renders the plans error state from an MSW failure', async () => {
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_MEMBERSHIP_LIFECYCLE_API.BASE), () => HttpResponse.json({ success: false, requestId: crypto.randomUUID(), statusCode: MANAGER_HTTP_STATUS.SERVER_ERROR, errorCode: 'INTERNAL_ERROR', message: 'Simulated failure', data: null }, { status: MANAGER_HTTP_STATUS.SERVER_ERROR }))
    );
    render(<ManagerMocksTestProviders><ManagerMembershipLifecycleMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('Failed to load plans')).toBeInTheDocument();
  });

  it('proves the real plan search changes the rendered dataset', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    render(<ManagerMocksTestProviders><ManagerMembershipLifecycleMain /></ManagerMocksTestProviders>);
    const search = await screen.findByPlaceholderText('Search plans...');
    await user.clear(search);
    await user.type(search, 'ZZZ-No-Such-Plan');
    expect(await screen.findByText(/No plans found for/)).toBeInTheDocument();
  });

  it('persists create, update, and delete mutations in the module-owned MSW plan state', async () => {
    const createdResponse = await ManagerMembershipLifecycleApi.createPlan({
      name: 'V14 Static CRUD Plan', tier: 'BRONZE', price1Month: 10000, price3Month: 27000,
      price6Month: 50000, price12Month: 90000, features: ['E2E-safe mock feature'], isActive: true,
    }, 'plans-static-crud-create-key');
    expect(createdResponse.success).toBe(true);
    expect(createdResponse.data?.name).toBe('V14 Static CRUD Plan');
    const createdPlan = createdResponse.data;
    if (!createdPlan) throw new Error('MSW create response did not include the created plan.');

    const createdList = await ManagerMembershipLifecycleApi.fetchPlans({ search: 'V14 Static CRUD Plan' });
    expect(createdList.data?.plans).toHaveLength(1);

    const updateResponse = await ManagerMembershipLifecycleApi.updatePlan(createdPlan.id, { name: 'V14 Static CRUD Plan Updated' }, 'plans-static-crud-update-key');
    expect(updateResponse.data?.name).toBe('V14 Static CRUD Plan Updated');
    const updatedList = await ManagerMembershipLifecycleApi.fetchPlans({ search: 'V14 Static CRUD Plan Updated' });
    expect(updatedList.data?.plans).toHaveLength(1);

    const deleteResponse = await ManagerMembershipLifecycleApi.deletePlan(createdPlan.id, 'plans-static-crud-delete-key');
    expect(deleteResponse.data?.id).toBe(createdPlan.id);
    const deletedList = await ManagerMembershipLifecycleApi.fetchPlans({ search: 'V14 Static CRUD Plan' });
    expect(deletedList.data?.plans).toHaveLength(0);
  });

  it('matches canonical tier filter values against fixture values without case drift', async () => {
    const response = await ManagerMembershipLifecycleApi.fetchPlans({ tier: 'BRONZE' });
    expect(response.success).toBe(true);
    expect(response.data?.plans.some((plan) => plan.tier.toUpperCase() === 'BRONZE')).toBe(true);
  });

  it('recovers from a 500 error when the Retry button is clicked', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    let callCount = 0;
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_MEMBERSHIP_LIFECYCLE_API.BASE), () => {
        callCount += 1;
        if (callCount === 1) {
          return HttpResponse.json({
            success: false,
            requestId: crypto.randomUUID(),
            statusCode: MANAGER_HTTP_STATUS.SERVER_ERROR,
            errorCode: 'INTERNAL_ERROR',
            message: 'Simulated failure',
            data: null,
          }, { status: MANAGER_HTTP_STATUS.SERVER_ERROR });
        }
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Recovered',
          data: {
            plans: [
              {
                id: 'plan-recovered',
                name: 'Recovered Plan',
                tier: 'BRONZE',
                price1Month: 150000,
                price3Month: 400000,
                price6Month: 750000,
                price12Month: 1400000,
                features: ['Gym Floor'],
                isActive: true,
              },
            ],
            total: 1,
          },
        });
      }),
    );

    render(<ManagerMocksTestProviders><ManagerMembershipLifecycleMain /></ManagerMocksTestProviders>);
    expect(await screen.findByTestId('manager_plans-grid-error')).toBeInTheDocument();
    await user.click(screen.getByTestId('manager_plans-grid-retry'));
    expect(await screen.findByText('Recovered Plan')).toBeInTheDocument();
  });

  it('clears search filters cleanly from the empty state Clear Filters action', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    render(<ManagerMocksTestProviders><ManagerMembershipLifecycleMain /></ManagerMocksTestProviders>);

    const search = await screen.findByPlaceholderText('Search plans...');
    await user.clear(search);
    await user.type(search, 'ZZZ-No-Such-Plan');
    expect(await screen.findByTestId('manager_plans-empty-clear-filters')).toBeInTheDocument();

    await user.click(screen.getByTestId('manager_plans-empty-clear-filters'));
    expect(await screen.findByText(/Basic Plan|Gold Plan|Gold/i)).toBeInTheDocument();
  });

  it('maps 400 validationErrors to inline field + root alert and reuses Idempotency-Key on retry', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    const seenKeys: Array<string | null> = [];
    let attempt = 0;

    managerMswServer.use(
      http.post(ManagerInfrastructureMockApiUrl(MANAGER_MEMBERSHIP_LIFECYCLE_API.BASE), async ({ request }) => {
        attempt += 1;
        seenKeys.push(request.headers.get('Idempotency-Key'));
        if (attempt === 1) {
          return HttpResponse.json({
            success: false,
            requestId: crypto.randomUUID(),
            statusCode: StatusCodes.BAD_REQUEST,
            errorCode: 'VALIDATION_ERROR',
            message: 'Plan creation validation failed',
            validationErrors: [{ field: 'name', message: 'Plan name already exists' }],
            data: null,
          }, { status: StatusCodes.BAD_REQUEST });
        }
        const body = await request.json() as Record<string, unknown>;
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Created',
          data: {
            id: 'plan-created-retry',
            name: String(body.name ?? 'Enterprise Plan'),
            tier: String(body.tier ?? 'BRONZE'),
            price1Month: Number(body.price1Month ?? 100000),
            price3Month: Number(body.price3Month ?? 270000),
            price6Month: Number(body.price6Month ?? 500000),
            price12Month: Number(body.price12Month ?? 900000),
            features: ['Sauna'],
            isActive: true,
          },
        });
      }),
    );

    render(<ManagerMocksTestProviders><ManagerMembershipLifecycleMain /></ManagerMocksTestProviders>);
    await user.click(await screen.findByTestId('manager_plans-managerplanstoolbar-button-create-plan'));
    await user.type(screen.getByTestId('manager_plans-managerplanscrudmodal-input-name'), 'Enterprise Retry Plan');
    for (const [id, val] of [
      ['manager_plans-managerplanscrudmodal-input-price1Month', '1000'],
      ['manager_plans-managerplanscrudmodal-input-price3Month', '2700'],
      ['manager_plans-managerplanscrudmodal-input-price6Month', '5000'],
      ['manager_plans-managerplanscrudmodal-input-price12Month', '9000'],
    ] as const) {
      const input = screen.getByTestId(id);
      await user.clear(input);
      await user.type(input, val);
    }
    await user.type(screen.getByTestId('manager_plans-managerplanscrudmodal-textarea-features'), 'Sauna');
    await user.click(screen.getByTestId('manager_plans-managerplanscrudmodal-button-submit'));

    expect(await screen.findByTestId('manager_plans-crud-modal-name-error')).toHaveTextContent('Plan name already exists');
    expect(screen.getByTestId('manager_plans-crud-modal-root-error')).toHaveTextContent('Plan creation validation failed');

    await user.click(screen.getByTestId('manager_plans-managerplanscrudmodal-button-submit'));
    await waitFor(() => expect(screen.queryByTestId('manager_plans-managerplanscrudmodal-dialog')).not.toBeInTheDocument());
    expect(seenKeys).toHaveLength(2);
    expect(seenKeys[0]).toBeTruthy();
    expect(seenKeys[0]).toBe(seenKeys[1]);
  });
});
