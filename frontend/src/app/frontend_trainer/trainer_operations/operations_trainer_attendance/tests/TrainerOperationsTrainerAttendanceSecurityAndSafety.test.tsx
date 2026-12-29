import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StatusCodes } from 'http-status-codes';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { TrainerOperationsTrainerAttendanceApiError } from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/api/TrainerOperationsTrainerAttendanceAttendanceApi';
import TrainerOperationsTrainerAttendanceMain from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/components/TrainerOperationsTrainerAttendanceMain';
import TrainerOperationsTrainerAttendanceSectionErrorBoundary from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/components/TrainerOperationsTrainerAttendanceSectionErrorBoundary';
import { TRAINER_OPERATIONS_TRAINER_ATTENDANCE_ROUTES } from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/config/trainer_operations_trainer_attendance.url_config';
import hiLocale from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/locales/trainer_operations_trainer_attendance_hi.json';
import {
  TrainerAttendanceMockHandlers,
  resetTrainerAttendanceMockData,
} from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/mocks/handlers/TrainerOperationsTrainerAttendanceAttendanceMockHandlers';
import { useTrainerAttendanceStore } from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/state/useTrainerOperationsTrainerAttendanceAttendanceStore';
import { normalizeTrainerAttendanceQueryScope } from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/utils/TrainerOperationsTrainerAttendanceQueryScope';
import { sanitizeTrainerAttendanceCsvCell } from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/utils/TrainerOperationsTrainerAttendanceSafetyUtils';
import { TrainerInfrastructureUserSafeError } from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/utils/TrainerOperationsTrainerAttendanceTrainerInfrastructureUserSafeError';

const stableRouter = { push: vi.fn(), replace: vi.fn(), back: vi.fn() };
const stableParams = new URLSearchParams('range=this_month&startDate=2026-01-01&endDate=2026-12-31');
const stableTranslators: Record<string, (key: string, values?: Record<string, string | number>) => string> = {};

function getHiTranslator(ns = 'TRAINER_ATTENDANCE') {
  if (!stableTranslators[ns]) {
    const buckets: Record<string, Record<string, string>> = {
      TRAINER_ATTENDANCE: hiLocale.TRAINER_ATTENDANCE,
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
  usePathname: () => TRAINER_OPERATIONS_TRAINER_ATTENDANCE_ROUTES.LIST,
  useSearchParams: () => stableParams,
}));

vi.mock('next-intl', () => ({
  useLocale: () => 'hi',
  useTranslations: (ns?: string) => getHiTranslator(ns),
}));

vi.mock('@/lib/logger', () => ({
  logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() },
}));

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...actual,
    getUser: () => ({ id: 's1', tenantId: 'gym-alpha', role: 'TRAINER', name: 'Trainer One' }),
  };
});

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => false,
    user: { id: 's1', tenantId: 'gym-alpha', role: 'TRAINER', name: 'Trainer One' },
  }),
}));

const defaultHandlers = [
  ...TrainerAttendanceMockHandlers,
  http.get('*/frontend_auth/auth/token', () => HttpResponse.json({ token: null }, { status: StatusCodes.OK })),
];
const server = setupServer(...defaultHandlers);

describe('operations_trainer_attendance security, safety, boundary, and Hindi checks', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterAll(() => server.close());

  beforeEach(() => {
    resetTrainerAttendanceMockData();
    useTrainerAttendanceStore.getState().setViewMode('calendar');
  });

  afterEach(() => {
    server.resetHandlers(...defaultHandlers);
    vi.restoreAllMocks();
  });

  it('neutralizes CSV formula injection prefixes and escapes quotes', () => {
    expect(sanitizeTrainerAttendanceCsvCell('=CMD|"/C calc"!A0')).toBe('"\'=CMD|""/C calc""!A0"');
    expect(sanitizeTrainerAttendanceCsvCell('+91')).toBe('"\'+91"');
    expect(sanitizeTrainerAttendanceCsvCell('@SUM(A1)')).toBe('"\'@SUM(A1)"');
    expect(sanitizeTrainerAttendanceCsvCell('-10')).toBe('"\'-10"');
    expect(sanitizeTrainerAttendanceCsvCell('Biometric')).toBe('"Biometric"');
  });

  it('gates user-safe errors strictly on TrainerOperationsTrainerAttendanceApiError', () => {
    expect(TrainerInfrastructureUserSafeError(new Error('SQL failure in trainer attendance'), 'Fallback')).toBe('Fallback');
    const safeApiError = new TrainerOperationsTrainerAttendanceApiError(
      'You are already checked in.',
      'ALREADY_CHECKED_IN',
      StatusCodes.CONFLICT,
    );
    expect(TrainerInfrastructureUserSafeError(safeApiError, 'Fallback')).toBe('You are already checked in.');
    const leakyApiError = new TrainerOperationsTrainerAttendanceApiError(
      'Prisma TypeError at attendanceService.ts:12',
      'INTERNAL_ERROR',
      StatusCodes.INTERNAL_SERVER_ERROR,
    );
    expect(TrainerInfrastructureUserSafeError(leakyApiError, 'Fallback')).toBe('Fallback');
  });

  it('normalizes query scope deterministically with fallback tenant, branch, and user', () => {
    expect(normalizeTrainerAttendanceQueryScope(null)).toEqual({
      tenantId: 'no-tenant',
      branchId: 'all',
      userId: 'anon',
    });
    expect(normalizeTrainerAttendanceQueryScope({ id: 42, tenantId: 'gym-9', branchId: 'br-2' })).toEqual({
      tenantId: 'gym-9',
      branchId: 'br-2',
      userId: '42',
    });
  });

  it('isolates render failures inside SectionErrorBoundary and recovers on refresh', async () => {
    const user = userEvent.setup();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let shouldThrow = true;

    function FlakyChild() {
      if (shouldThrow) throw new Error('Simulated render crash');
      return <div>Recovered trainer attendance section</div>;
    }

    render(
      <TrainerOperationsTrainerAttendanceSectionErrorBoundary sectionName="KPIs">
        <FlakyChild />
      </TrainerOperationsTrainerAttendanceSectionErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(hiLocale.TRAINER_ATTENDANCE.TEXT_TA_SECTION_ERROR_TITLE);
    shouldThrow = false;
    await user.click(screen.getByRole('button', { name: hiLocale.TRAINER_ATTENDANCE.TEXT_REFRESH }));
    expect(screen.getByText('Recovered trainer attendance section')).toBeInTheDocument();
  });

  it('renders self-attendance heading cleanly in Hindi locale via MSW', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    render(
      <QueryClientProvider client={queryClient}>
        <TrainerOperationsTrainerAttendanceMain />
      </QueryClientProvider>,
    );

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(hiLocale.TRAINER_ATTENDANCE.TEXT_MY_ATTENDANCE_TAB);
  });
});
