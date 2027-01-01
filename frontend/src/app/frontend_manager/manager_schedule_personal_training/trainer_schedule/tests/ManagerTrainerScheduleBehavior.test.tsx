// RESPONSIBILITY: Renders or orchestrates the owning Manager feature UI; API transport and business rules remain in module-owned hooks/services.
import { MANAGER_TRAINER_SCHEDULE_API } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/config/manager_trainer_schedule.url_config';
import { StatusCodes } from 'http-status-codes';
import { render, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';

import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => false,
    user: { id: 'mgr-1', tenantId: 'gym-1', branchId: null },
  }),
}));

import { ManagerTrainerScheduleApi } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/api/manager_trainer_schedule.api';
import ManagerTrainerScheduleMain from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/components/ManagerTrainerScheduleMain';
import { managerScheduleHandlers, resetManagerTrainerScheduleMockState } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/mocks/handlers/ManagerTrainerScheduleMockHandlers';
import { useManagerTrainerScheduleUiStore } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/state/useManagerTrainerScheduleUiStore';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  managerMswServer.use(...managerScheduleHandlers);
  resetManagerTrainerScheduleMockState();
  useManagerTrainerScheduleUiStore.setState({
    toast: null,
    shiftModal: { open: false, editShift: null, trainerId: null },
  });
});
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('Manager Schedule user-visible behavior', () => {
  it('renders the real feature UI against module MSW handlers', async () => {
    render(<ManagerMocksTestProviders><ManagerTrainerScheduleMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('Trainer Schedule')).toBeInTheDocument();
    expect(await screen.findByText('Vikram Singh')).toBeInTheDocument();
  });

  it('proves module MSW supplies non-placeholder API data', async () => {
    const response = await ManagerTrainerScheduleApi.fetchSchedule({ page: '1', limit: '10' });
    expect(response.success).toBe(true);
    expect(response.data?.trainers?.length ?? 0).toBeGreaterThan(0);
  });
it('renders the schedule empty search state from an MSW response', async () => {
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_TRAINER_SCHEDULE_API.BASE), () => HttpResponse.json({ requestId: crypto.randomUUID(), success: true, message: 'Empty result', data: { trainers: [], kpis: { totalTrainers: 0, trainersOnDutyToday: 0, trainersOnLeaveToday: 0, totalShiftsThisWeek: 0, totalClassesThisWeek: 0, avgOccupancyRate: 0, totalEnrolledMembers: 0 } } }))
    );
    render(<ManagerMocksTestProviders><ManagerTrainerScheduleMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('No trainers found')).toBeInTheDocument();
  });

  it('renders the schedule error state and recovers cleanly on Try Again', async () => {
    let shouldFail = true;
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_TRAINER_SCHEDULE_API.BASE), () => {
        if (shouldFail) {
          return HttpResponse.json({ success: false, message: 'Simulated failure', data: null, errorCode: 'INTERNAL_ERROR', statusCode: StatusCodes.INTERNAL_SERVER_ERROR, requestId: crypto.randomUUID() }, { status: StatusCodes.INTERNAL_SERVER_ERROR });
        }
        return HttpResponse.json({
          requestId: crypto.randomUUID(),
          success: true,
          message: 'Schedule fetched',
          data: {
            trainers: [],
            kpis: { totalTrainers: 0, trainersOnDutyToday: 0, trainersOnLeaveToday: 0, totalShiftsThisWeek: 0, totalClassesThisWeek: 0, avgOccupancyRate: 0, totalEnrolledMembers: 0 },
          },
        });
      }),
    );
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    render(<ManagerMocksTestProviders><ManagerTrainerScheduleMain /></ManagerMocksTestProviders>);
    expect((await screen.findAllByText(/Simulated failure|Unable to complete the request/i)).length).toBeGreaterThan(0);

    shouldFail = false;
    await user.click(screen.getByTestId('manager_schedule-manager-schedule-content-retry'));
    expect(await screen.findByText('No trainers found')).toBeInTheDocument();
  });

  it('proves schedule search filters cards and Clear Filters restores trainer rows', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    render(<ManagerMocksTestProviders><ManagerTrainerScheduleMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('Vikram Singh')).toBeInTheDocument();
    const search = await screen.findByPlaceholderText('Search trainer...');
    await user.clear(search);
    await user.type(search, 'ZZZ-No-Such-Trainer', { delay: 1 });
    expect(await screen.findByText('No trainers match your search.', {}, { timeout: 3000 })).toBeInTheDocument();

    await user.click(await screen.findByTestId('manager_schedule-schedule-empty-clear-filters'));
    expect(search).toHaveValue('');
    expect(await screen.findByText('Vikram Singh')).toBeInTheDocument();
  }, 10000);

  it('reuses identical Idempotency-Key when retrying shift creation and handles delete failure cleanly', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    const capturedKeys: string[] = [];
    let attempt = 0;

    managerMswServer.use(
      http.post(ManagerInfrastructureMockApiUrl(MANAGER_TRAINER_SCHEDULE_API.SHIFTS), async ({ request }) => {
        attempt += 1;
        capturedKeys.push(request.headers.get('Idempotency-Key') ?? '');
        if (attempt === 1) {
          return HttpResponse.json(
            { success: false, message: 'Shift creation gateway error', data: null, errorCode: 'SERVER_ERROR', statusCode: StatusCodes.INTERNAL_SERVER_ERROR, requestId: crypto.randomUUID() },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        const body = (await request.json()) as { trainerId: string; day: string; startTime: string; endTime: string; status: string; notes?: string; location?: string };
        return HttpResponse.json({
          requestId: crypto.randomUUID(),
          success: true,
          message: 'Shift created',
          data: {
            id: 'shift-created-retry-1',
            trainerId: body.trainerId,
            trainerName: 'Vikram Singh',
            trainerRole: 'Head Trainer',
            day: body.day,
            startTime: body.startTime,
            endTime: body.endTime,
            status: body.status,
            notes: body.notes,
            location: body.location,
          },
        });
      }),
      http.delete(ManagerInfrastructureMockApiUrl(`${MANAGER_TRAINER_SCHEDULE_API.SHIFTS}/:id`), () =>
        HttpResponse.json(
          { success: false, message: 'Shift delete locked', data: null, errorCode: 'SHIFT_LOCKED', statusCode: StatusCodes.CONFLICT, requestId: crypto.randomUUID() },
          { status: StatusCodes.CONFLICT },
        ),
      ),
    );

    render(<ManagerMocksTestProviders><ManagerTrainerScheduleMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('Vikram Singh')).toBeInTheDocument();

    // Open add shift modal from weekly grid empty slot
    const addButtons = screen.getAllByTestId('manager_schedule-schedule-managerscheduleweeklygrid-button-add-shift-for-on');
    await user.click(addButtons[0]);

    const submitButton = await screen.findByTestId('manager_schedule-manager-schedule-shift-modal-button-submit');
    await user.click(submitButton);

    expect(await screen.findByText('Shift creation gateway error')).toBeInTheDocument();
    await user.click(submitButton);

    await waitFor(() => expect(screen.queryByTestId('manager_schedule-managerscheduleshiftmodal-dialog')).not.toBeInTheDocument());
    expect(capturedKeys).toHaveLength(2);
    expect(capturedKeys[0].length).toBeGreaterThan(0);
    expect(capturedKeys[0]).toBe(capturedKeys[1]);

    // Attempt shift deletion that returns 409 -> caught safely without unhandled rejection
    const deleteButtons = screen.getAllByLabelText('Delete shift');
    await user.click(deleteButtons[0]);
    const dialog = await screen.findByRole('dialog');
    const buttons = within(dialog).getAllByRole('button');
    await user.click(buttons[buttons.length - 1]);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  }, 15000);

});
