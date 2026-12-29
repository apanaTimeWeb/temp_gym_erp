import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StatusCodes } from 'http-status-codes';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { TrainerOperationsMemberAttendanceApiError } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/api/TrainerOperationsMemberAttendanceAttendanceApi';
import TrainerOperationsMemberAttendanceMembersMain from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/components/TrainerOperationsMemberAttendanceMembersMain';
import TrainerOperationsMemberAttendanceSectionErrorBoundary from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/components/TrainerOperationsMemberAttendanceSectionErrorBoundary';
import { TRAINER_OPERATIONS_MEMBER_ATTENDANCE_ROUTES } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/config/trainer_operations_member_attendance.url_config';
import hiLocale from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/locales/trainer_operations_member_attendance_hi.json';
import {
  TrainerAttendanceMockHandlers,
  resetTrainerAttendanceMockData,
} from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/mocks/handlers/TrainerOperationsMemberAttendanceAttendanceMockHandlers';
import { normalizeMemberAttendanceQueryScope } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/utils/TrainerOperationsMemberAttendanceQueryScope';
import { sanitizeMemberAttendanceCsvCell } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/utils/TrainerOperationsMemberAttendanceSafetyUtils';
import { TrainerInfrastructureUserSafeError } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/utils/TrainerOperationsMemberAttendanceTrainerInfrastructureUserSafeError';

const stableRouter = { push: vi.fn(), replace: vi.fn() };
const stableParams = new URLSearchParams();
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
  usePathname: () => TRAINER_OPERATIONS_MEMBER_ATTENDANCE_ROUTES.LIST,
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
    getUser: () => ({ id: 'tr-1', tenantId: 'gym-1', branchId: 'br-1', role: 'TRAINER', name: 'Trainer One' }),
  };
});

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => false,
    user: { id: 'tr-1', tenantId: 'gym-1', branchId: 'br-1', role: 'TRAINER', name: 'Trainer One' },
  }),
}));

vi.mock('@/lib/navigation_guard', () => ({ useTrainerNavigationGuard: () => true }));
vi.mock('@/components/trainer/navigation/TrainerDirtyFormGuard', () => ({
  useTrainerNavigationGuardStore: {
    getState: () => ({ setSourceDirty: vi.fn(), hasDirtySources: () => false }),
  },
}));

const defaultHandlers = [
  ...TrainerAttendanceMockHandlers,
  http.get('*/frontend_auth/auth/token', () => HttpResponse.json({ token: null }, { status: StatusCodes.OK })),
];
const server = setupServer(...defaultHandlers);

describe('operations_member_attendance security, safety, boundary, and Hindi checks', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterAll(() => server.close());

  beforeEach(() => {
    resetTrainerAttendanceMockData();
  });

  afterEach(() => {
    server.resetHandlers(...defaultHandlers);
    vi.restoreAllMocks();
  });

  it('neutralizes CSV formula injection prefixes and escapes quotes', () => {
    expect(sanitizeMemberAttendanceCsvCell('=HYPERLINK("http://evil")')).toBe('"\'=HYPERLINK(""http://evil"")"');
    expect(sanitizeMemberAttendanceCsvCell('+44')).toBe('"\'+44"');
    expect(sanitizeMemberAttendanceCsvCell('@SUM(A1)')).toBe('"\'@SUM(A1)"');
    expect(sanitizeMemberAttendanceCsvCell('-5')).toBe('"\'-5"');
    expect(sanitizeMemberAttendanceCsvCell('Rahul Sharma')).toBe('"Rahul Sharma"');
  });

  it('gates user-safe errors strictly on TrainerOperationsMemberAttendanceApiError', () => {
    expect(TrainerInfrastructureUserSafeError(new Error('SQL failure in attendance'), 'Fallback')).toBe('Fallback');
    const safeApiError = new TrainerOperationsMemberAttendanceApiError(
      'Member is already checked in.',
      'ALREADY_CHECKED_IN',
      StatusCodes.CONFLICT,
    );
    expect(TrainerInfrastructureUserSafeError(safeApiError, 'Fallback')).toBe('Member is already checked in.');
    const leakyApiError = new TrainerOperationsMemberAttendanceApiError(
      'Prisma TypeError at attendanceService.ts:19',
      'INTERNAL_ERROR',
      StatusCodes.INTERNAL_SERVER_ERROR,
    );
    expect(TrainerInfrastructureUserSafeError(leakyApiError, 'Fallback')).toBe('Fallback');
  });

  it('normalizes query scope deterministically with fallback tenant, branch, and user', () => {
    expect(normalizeMemberAttendanceQueryScope(null)).toEqual({
      tenantId: 'no-tenant',
      branchId: 'all',
      userId: 'anon',
    });
    expect(normalizeMemberAttendanceQueryScope({ id: 'tr-5', gymId: 'gym-9', branchId: 'br-3' })).toEqual({
      tenantId: 'gym-9',
      branchId: 'br-3',
      userId: 'tr-5',
    });
  });

  it('isolates render failures inside SectionErrorBoundary and recovers on refresh', async () => {
    const user = userEvent.setup();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let shouldThrow = true;

    function FlakyChild() {
      if (shouldThrow) throw new Error('Simulated crash');
      return <div>Recovered attendance section</div>;
    }

    render(
      <TrainerOperationsMemberAttendanceSectionErrorBoundary sectionName="KPIs">
        <FlakyChild />
      </TrainerOperationsMemberAttendanceSectionErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(hiLocale.TRAINER_ATTENDANCE.TEXT_MA_SECTION_ERROR_TITLE);
    shouldThrow = false;
    await user.click(screen.getByRole('button', { name: hiLocale.TRAINER_ATTENDANCE.TEXT_REFRESH }));
    expect(screen.getByText('Recovered attendance section')).toBeInTheDocument();
  });

  it('renders members attendance heading cleanly in Hindi locale via MSW', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    render(
      <QueryClientProvider client={queryClient}>
        <TrainerOperationsMemberAttendanceMembersMain />
      </QueryClientProvider>,
    );

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(hiLocale.TRAINER_ATTENDANCE.TEXT_MEMBERS_TAB);
  });
});
