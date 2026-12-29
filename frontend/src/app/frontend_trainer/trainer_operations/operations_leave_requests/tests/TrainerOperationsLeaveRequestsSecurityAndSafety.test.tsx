import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StatusCodes } from 'http-status-codes';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { TrainerOperationsLeaveRequestsApiError } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/api/TrainerOperationsLeaveRequestsScheduleApi';
import TrainerOperationsLeaveRequestsMain from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/components/TrainerOperationsLeaveRequestsMain';
import TrainerOperationsLeaveRequestsSectionErrorBoundary from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/components/TrainerOperationsLeaveRequestsSectionErrorBoundary';
import { TRAINER_OPERATIONS_LEAVE_REQUESTS_ROUTES } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/config/trainer_operations_leave_requests.url_config';
import hiLocale from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/locales/trainer_operations_leave_requests_hi.json';
import {
  TrainerScheduleMockHandlers,
  resetTrainerScheduleMockData,
} from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/mocks/handlers/TrainerOperationsLeaveRequestsScheduleMockHandlers';
import { useTrainerScheduleStore } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/state/useTrainerOperationsLeaveRequestsScheduleStore';
import { normalizeLeaveRequestsQueryScope } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/utils/TrainerOperationsLeaveRequestsQueryScope';
import {
  isSafeLeaveAttachmentUrl,
  sanitizeLeaveRequestCsvCell,
} from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/utils/TrainerOperationsLeaveRequestsSafetyUtils';
import { TrainerInfrastructureUserSafeError } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/utils/TrainerOperationsLeaveRequestsTrainerInfrastructureUserSafeError';

const stableRouter = { push: vi.fn(), replace: vi.fn() };
const stableParams = new URLSearchParams();
const stableTranslators: Record<string, (key: string, values?: Record<string, string | number>) => string> = {};

function getHiTranslator(ns = 'TRAINER_SCHEDULE') {
  if (!stableTranslators[ns]) {
    const buckets: Record<string, Record<string, string>> = {
      TRAINER_SCHEDULE: hiLocale.TRAINER_SCHEDULE,
      TRAINER_INFRASTRUCTURE: hiLocale.TRAINER_INFRASTRUCTURE,
      TRAINER_SHELL: hiLocale.TRAINER_SHELL,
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
  useLocale: () => 'hi',
  useTranslations: (ns?: string) => getHiTranslator(ns),
}));

vi.mock('@/lib/logger', () => ({
  logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() },
}));

vi.mock('@/lib/navigation_guard', () => ({ useTrainerNavigationGuard: () => true }));
vi.mock('@/components/trainer/navigation/TrainerDirtyFormGuard', () => ({
  useTrainerNavigationGuardStore: {
    getState: () => ({ setSourceDirty: vi.fn(), hasDirtySources: () => false }),
  },
}));

const defaultHandlers = [
  ...TrainerScheduleMockHandlers,
  http.get('*/frontend_auth/auth/token', () => HttpResponse.json({ token: null }, { status: StatusCodes.OK })),
];
const server = setupServer(...defaultHandlers);

describe('operations_leave_requests security, safety, boundary, and Hindi checks', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterAll(() => server.close());

  beforeEach(() => {
    resetTrainerScheduleMockData();
    useTrainerScheduleStore.setState({ showLeaveModal: false });
  });

  afterEach(() => {
    server.resetHandlers(...defaultHandlers);
    vi.restoreAllMocks();
  });

  it('neutralizes CSV formula injection prefixes and escapes quotes', () => {
    expect(sanitizeLeaveRequestCsvCell('=CMD|"/C calc"!A0')).toBe('"\'=CMD|""/C calc""!A0"');
    expect(sanitizeLeaveRequestCsvCell('+1+1')).toBe('"\'+1+1"');
    expect(sanitizeLeaveRequestCsvCell('@SUM(A1)')).toBe('"\'@SUM(A1)"');
    expect(sanitizeLeaveRequestCsvCell('-10')).toBe('"\'-10"');
    expect(sanitizeLeaveRequestCsvCell('Family trip')).toBe('"Family trip"');
  });

  it('allows only http/https attachment URLs and blocks javascript/data URIs', () => {
    expect(isSafeLeaveAttachmentUrl('https://example.com/note.pdf')).toBe(true);
    expect(isSafeLeaveAttachmentUrl('http://example.com/note.pdf')).toBe(true);
    expect(isSafeLeaveAttachmentUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeLeaveAttachmentUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isSafeLeaveAttachmentUrl('not-a-url')).toBe(false);
    expect(isSafeLeaveAttachmentUrl('')).toBe(false);
  });

  it('gates user-safe error messages strictly on TrainerOperationsLeaveRequestsApiError', () => {
    expect(TrainerInfrastructureUserSafeError(new Error('SQL syntax error in leaves'), 'Fallback')).toBe('Fallback');
    const safeApiError = new TrainerOperationsLeaveRequestsApiError(
      'Leave dates overlap with an existing request.',
      'LEAVE_OVERLAP',
      StatusCodes.CONFLICT,
    );
    expect(TrainerInfrastructureUserSafeError(safeApiError, 'Fallback')).toBe('Leave dates overlap with an existing request.');
    const leakyApiError = new TrainerOperationsLeaveRequestsApiError(
      'Prisma TypeError at leaveService.ts:42',
      'INTERNAL_ERROR',
      StatusCodes.INTERNAL_SERVER_ERROR,
    );
    expect(TrainerInfrastructureUserSafeError(leakyApiError, 'Fallback')).toBe('Fallback');
  });

  it('normalizes query scope deterministically with fallback tenant, branch, and user', () => {
    expect(normalizeLeaveRequestsQueryScope(null)).toEqual({
      tenantId: 'no-tenant',
      branchId: 'all',
      userId: 'anon',
    });
    expect(normalizeLeaveRequestsQueryScope({ id: 'tr-9', gymId: 'gym-1', branchId: 'br-2' })).toEqual({
      tenantId: 'gym-1',
      branchId: 'br-2',
      userId: 'tr-9',
    });
  });

  it('isolates render failures inside SectionErrorBoundary and recovers on retry', async () => {
    const user = userEvent.setup();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let shouldThrow = true;

    function FlakyChild() {
      if (shouldThrow) throw new Error('Simulated render crash');
      return <div>Recovered leave section</div>;
    }

    render(
      <TrainerOperationsLeaveRequestsSectionErrorBoundary sectionName="KPIs">
        <FlakyChild />
      </TrainerOperationsLeaveRequestsSectionErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(hiLocale.TRAINER_SCHEDULE.TEXT_LR_SECTION_ERROR_TITLE);
    shouldThrow = false;
    await user.click(screen.getByRole('button', { name: hiLocale.TRAINER_SCHEDULE.TEXT_RETRY }));
    expect(screen.getByText('Recovered leave section')).toBeInTheDocument();
  });

  it('renders leave requests cleanly in Hindi locale via MSW', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    render(
      <QueryClientProvider client={queryClient}>
        <TrainerOperationsLeaveRequestsMain />
      </QueryClientProvider>,
    );

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(hiLocale.TRAINER_SCHEDULE.TEXT_LEAVE_REQUESTS);
    expect(await screen.findByTestId('trainer_schedule-schedule-leave-request-row-LR-001')).toBeInTheDocument();
  });
});
