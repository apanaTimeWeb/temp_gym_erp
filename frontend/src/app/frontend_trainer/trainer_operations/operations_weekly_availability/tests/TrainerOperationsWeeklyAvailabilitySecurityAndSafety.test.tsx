import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { TrainerOperationsWeeklyAvailabilityApiError } from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/api/TrainerOperationsWeeklyAvailabilityScheduleApi';
import TrainerOperationsWeeklyAvailabilityMain from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/components/TrainerOperationsWeeklyAvailabilityMain';
import TrainerOperationsWeeklyAvailabilitySectionErrorBoundary from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/components/TrainerOperationsWeeklyAvailabilitySectionErrorBoundary';
import enLocale from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/locales/trainer_operations_weekly_availability_en.json';
import hiLocale from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/locales/trainer_operations_weekly_availability_hi.json';
import {
  TrainerScheduleMockHandlers,
  resetTrainerScheduleMockData,
} from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/mocks/handlers/TrainerOperationsWeeklyAvailabilityScheduleMockHandlers';
import {
  DEFAULT_WEEKLY_AVAILABILITY_QUERY_SCOPE,
  normalizeWeeklyAvailabilityQueryScope,
} from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/utils/TrainerOperationsWeeklyAvailabilityQueryScope';
import { TRAINER_SCHEDULE_QUERY_KEYS } from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/utils/TrainerOperationsWeeklyAvailabilityScheduleQueryKeys';
import { TrainerInfrastructureUserSafeError } from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/utils/TrainerOperationsWeeklyAvailabilityTrainerInfrastructureUserSafeError';

vi.mock('next-intl', () => ({
  useLocale: () => 'hi',
  useTranslations: (namespace?: string) => (key: string) => {
    const table = hiLocale as Record<string, Record<string, string>>;
    return (namespace ? table[namespace]?.[key] : undefined) ?? key;
  },
}));

vi.mock('next/navigation', () => ({
  usePathname: () => '/frontend_trainer/trainer_operations/operations_weekly_availability',
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), back: vi.fn() }),
}));

vi.mock('@/lib/logger', () => ({
  logger: {
    error: vi.fn(),
    warn: vi.fn(),
    info: vi.fn(),
    debug: vi.fn(),
  },
}));

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => false,
    user: { id: 'trainer-1', tenantId: 'gym-alpha', role: 'TRAINER', name: 'Trainer One' },
  }),
}));

const defaultHandlers = [
  ...TrainerScheduleMockHandlers,
  http.get('*/frontend_auth/auth/token', () => HttpResponse.json({ token: null }, { status: StatusCodes.OK })),
];
const server = setupServer(...defaultHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterAll(() => server.close());
beforeEach(() => {
  vi.clearAllMocks();
  resetTrainerScheduleMockData();
  server.resetHandlers(...defaultHandlers);
});

function withQueryClient(children: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('OperationsWeeklyAvailability security, scoping, and resilience', () => {
  it('strictly gates user-safe errors on TrainerOperationsWeeklyAvailabilityApiError', () => {
    const fallback = 'Unable to save availability.';
    const apiErr = new TrainerOperationsWeeklyAvailabilityApiError(
      'Weekend slots cannot overlap.',
      'AVAILABILITY_CONFLICT',
      StatusCodes.CONFLICT,
    );
    expect(TrainerInfrastructureUserSafeError(apiErr, fallback)).toBe('Weekend slots cannot overlap.');
    expect(TrainerInfrastructureUserSafeError(new Error('SQL syntax error near SELECT * FROM users'), fallback)).toBe(fallback);
    expect(TrainerInfrastructureUserSafeError(new TypeError('Cannot read properties of undefined'), fallback)).toBe(fallback);
    expect(TrainerInfrastructureUserSafeError('plain string error', fallback)).toBe(fallback);
  });

  it('normalizes deterministic tenant, branch, and user query scope keys', () => {
    expect(normalizeWeeklyAvailabilityQueryScope(null)).toEqual(DEFAULT_WEEKLY_AVAILABILITY_QUERY_SCOPE);
    expect(normalizeWeeklyAvailabilityQueryScope({ id: ' t-1 ', gymId: ' g-2 ', branchId: ' b-3 ' })).toEqual({
      tenantId: 'g-2',
      branchId: 'b-3',
      userId: 't-1',
    });
    expect(TRAINER_SCHEDULE_QUERY_KEYS.schedule({ tenantId: 'g-2', branchId: 'b-3', userId: 't-1' })).toEqual([
      'trainer_schedule',
      { tenantId: 'g-2', branchId: 'b-3', userId: 't-1' },
      'schedule',
    ]);
  });

  it('catches section render failures and recovers after clicking retry', () => {
    let shouldThrow = true;
    function FlakySection() {
      if (shouldThrow) throw new Error('boom');
      return <div data-testid="recovered-section">Recovered</div>;
    }

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <TrainerOperationsWeeklyAvailabilitySectionErrorBoundary sectionName="Weekly Availability">
        <FlakySection />
      </TrainerOperationsWeeklyAvailabilitySectionErrorBoundary>,
    );

    const alert = screen.getByRole('alert', { name: 'Weekly Availability' });
    expect(alert).toBeInTheDocument();
    expect(alert).toHaveTextContent(hiLocale.TRAINER_SCHEDULE.TEXT_WA_SECTION_ERROR_TITLE);

    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: hiLocale.TRAINER_SCHEDULE.TEXT_RETRY }));
    expect(screen.getByTestId('recovered-section')).toBeInTheDocument();
    consoleSpy.mockRestore();
  });

  it('renders Hindi locale headings and loaded availability rows through MSW', async () => {
    render(withQueryClient(<TrainerOperationsWeeklyAvailabilityMain />));
    expect(screen.getByRole('heading', { name: hiLocale.TRAINER_SCHEDULE.TEXT_WEEKLY_AVAILABILITY })).toBeInTheDocument();
    expect(await screen.findByTestId('trainer_schedule-weekly-availability-toggle-monday')).toBeInTheDocument();
    expect(enLocale.TRAINER_SCHEDULE.TEXT_WA_SECTION_ERROR_TITLE).toBeTruthy();
    expect(hiLocale.TRAINER_SCHEDULE.TEXT_WA_SECTION_ERROR_TITLE).toBeTruthy();
  });
});
