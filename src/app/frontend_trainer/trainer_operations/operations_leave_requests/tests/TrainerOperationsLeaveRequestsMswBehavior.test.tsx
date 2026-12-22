import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StatusCodes } from 'http-status-codes';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import TrainerOperationsLeaveRequestsMain from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/components/TrainerOperationsLeaveRequestsMain';
import { TRAINER_OPERATIONS_LEAVE_REQUESTS_API, TRAINER_OPERATIONS_LEAVE_REQUESTS_ROUTES } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/config/trainer_operations_leave_requests.url_config';
import enLocale from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/locales/trainer_operations_leave_requests_en.json';
import {
  TrainerScheduleMockHandlers,
  resetTrainerScheduleMockData,
} from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/mocks/handlers/TrainerOperationsLeaveRequestsScheduleMockHandlers';
import { useTrainerScheduleStore } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/state/useTrainerOperationsLeaveRequestsScheduleStore';
import { TRAINER_SCHEDULE_QUERY_KEYS } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/utils/TrainerOperationsLeaveRequestsScheduleQueryKeys';

const stableRouter = { push: vi.fn(), replace: vi.fn() };
const stableParams = new URLSearchParams();
const stableTranslators: Record<string, (key: string, values?: Record<string, string | number>) => string> = {};

function getTranslator(ns = 'TRAINER_SCHEDULE') {
  if (!stableTranslators[ns]) {
    const buckets: Record<string, Record<string, string>> = {
      TRAINER_SCHEDULE: enLocale.TRAINER_SCHEDULE,
      TRAINER_INFRASTRUCTURE: enLocale.TRAINER_INFRASTRUCTURE,
      TRAINER_SHELL: enLocale.TRAINER_SHELL,
    };
    stableTranslators[ns] = (key: string, values?: Record<string, string | number>) => {
      let text = buckets[ns]?.[key] ?? key;
      if (values) {
        Object.entries(values).forEach(([varName, val]) => {
          text = text.replaceAll(`{${varName}}`, String(val));
        });
      }
      return text;
    };
  }
  return stableTranslators[ns];
}

vi.mock('next/navigation', () => ({
  useRouter: () => stableRouter,
  usePathname: () => TRAINER_OPERATIONS_LEAVE_REQUESTS_ROUTES.LIST,
  useSearchParams: () => stableParams,
}));

vi.mock('next-intl', () => ({
  useLocale: () => 'en',
  useTranslations: (ns?: string) => getTranslator(ns),
}));

vi.mock('@/lib/navigation_guard', () => ({ useTrainerNavigationGuard: () => true }));
vi.mock('@/components/trainer/navigation/TrainerDirtyFormGuard', () => ({
  useTrainerNavigationGuardStore: {
    getState: () => ({ setSourceDirty: vi.fn(), hasDirtySources: () => false }),
  },
}));

const server = setupServer(...TrainerScheduleMockHandlers);

function renderMain() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <TrainerOperationsLeaveRequestsMain />
    </QueryClientProvider>,
  );
}

describe('operations_leave_requests MSW behavioral flows', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterAll(() => server.close());

  beforeEach(() => {
    resetTrainerScheduleMockData();
    useTrainerScheduleStore.setState({ showLeaveModal: false });
  });

  afterEach(() => {
    server.resetHandlers();
    vi.restoreAllMocks();
  });

  it('loads leaves via MSW, supports QuickView + filters + CSV export + Request Leave with Idempotency-Key', async () => {
    const user = userEvent.setup();
    if (!('createObjectURL' in URL)) {
      Object.defineProperty(URL, 'createObjectURL', { value: () => 'blob:mock-csv', writable: true });
    }
    if (!('revokeObjectURL' in URL)) {
      Object.defineProperty(URL, 'revokeObjectURL', { value: () => undefined, writable: true });
    }
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-csv');
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    const postKeys: string[] = [];
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'POST' && request.url.includes(TRAINER_OPERATIONS_LEAVE_REQUESTS_API.LEAVES)) {
        postKeys.push(request.headers.get('Idempotency-Key') ?? '');
      }
    });

    renderMain();
    expect(await screen.findByTestId('trainer_schedule-schedule-leave-request-row-LR-001')).toBeInTheDocument();
    expect(screen.getByTestId('trainer_schedule-schedule-leave-request-row-LR-002')).toBeInTheDocument();

    // QuickView open & close
    await user.click(screen.getByTestId('trainer_schedule-leave-view-LR-002'));
    expect(await screen.findByTestId('trainer_leave-quick-view-modal')).toBeInTheDocument();
    await user.click(screen.getByLabelText('Close modal'));
    await waitFor(() => expect(screen.queryByTestId('trainer_leave-quick-view-modal')).not.toBeInTheDocument());

    // Filter by PENDING hides LR-001
    await user.click(screen.getByRole('button', { name: /Pending \(1\)/i }));
    expect(screen.queryByTestId('trainer_schedule-schedule-leave-request-row-LR-001')).not.toBeInTheDocument();
    expect(screen.getByTestId('trainer_schedule-schedule-leave-request-row-LR-002')).toBeInTheDocument();

    // Export CSV
    await user.click(screen.getByTestId('trainer_leave-export-csv'));
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);

    // Request new leave via drawer
    await user.click(screen.getByTestId('trainer_schedule-schedule-leave_requests_request_leave'));
    fireEvent.change(screen.getByTestId('trainer_schedule-trainerschedulerequestleavemodal-input_5'), { target: { value: '2026-12-28' } });
    fireEvent.change(screen.getByTestId('trainer_schedule-trainerschedulerequestleavemodal-input_6'), { target: { value: '2026-12-29' } });
    fireEvent.change(screen.getByTestId('trainer_schedule-trainerschedulerequestleavemodal-textarea_7'), { target: { value: 'Family winter trip' } });
    await user.click(screen.getByTestId('trainer_schedule-schedule-request_leave_modal_submit'));

    await waitFor(() => expect(postKeys).toHaveLength(1));
    expect(postKeys[0]).not.toBe('');
    await waitFor(() => expect(screen.queryByTestId('trainer_schedule-trainerschedulerequestleavemodal-form_3')).not.toBeInTheDocument());
  });

  it('withdraws a pending leave and reuses Idempotency-Key across failed retries', async () => {
    const user = userEvent.setup();
    const deleteKeys: string[] = [];
    let failFirstDelete = true;

    server.use(
      http.delete(`*${TRAINER_OPERATIONS_LEAVE_REQUESTS_API.LEAVES}/:id`, ({ request }) => {
        deleteKeys.push(request.headers.get('Idempotency-Key') ?? '');
        if (failFirstDelete) {
          failFirstDelete = false;
          return HttpResponse.json(
            { success: false, message: 'Server error', data: null, error: 'Server error', errorCode: 'SERVER_ERROR', statusCode: StatusCodes.INTERNAL_SERVER_ERROR, requestId: 'err-del' },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return HttpResponse.json({ success: true, message: 'Leave request withdrawn successfully', data: null, requestId: 'ok-del' });
      }),
    );

    renderMain();
    expect(await screen.findByTestId('trainer_schedule-leave-withdraw-LR-002')).toBeInTheDocument();

    await user.click(screen.getByTestId('trainer_schedule-leave-withdraw-LR-002'));
    await user.click(screen.getByTestId('trainer_infrastructure-trainerinfrastructureconfirmmodal-button_5'));
    await waitFor(() => expect(deleteKeys).toHaveLength(1));

    await user.click(screen.getByTestId('trainer_schedule-leave-withdraw-LR-002'));
    await user.click(screen.getByTestId('trainer_infrastructure-trainerinfrastructureconfirmmodal-button_5'));
    await waitFor(() => expect(deleteKeys).toHaveLength(2));

    expect(deleteKeys[0]).not.toBe('');
    expect(deleteKeys[1]).toBe(deleteKeys[0]);
  });

  it('scopes leave schedule query keys by tenantId, branchId and userId', () => {
    const keyA = TRAINER_SCHEDULE_QUERY_KEYS.schedule({ tenantId: 'gym-a', userId: 'tr-1' });
    const keyB = TRAINER_SCHEDULE_QUERY_KEYS.schedule({ tenantId: 'gym-b', userId: 'tr-1' });
    expect(keyA).not.toEqual(keyB);
    expect(keyA).toEqual(['trainer_schedule', { tenantId: 'gym-a', branchId: 'all', userId: 'tr-1' }, 'schedule']);
  });
});
