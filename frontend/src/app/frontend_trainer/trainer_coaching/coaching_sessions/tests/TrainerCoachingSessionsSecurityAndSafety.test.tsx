import { StatusCodes } from 'http-status-codes';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { TrainerSessionsApiError } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/api/TrainerCoachingSessionsApi';
import TrainerSessionsMain from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/components/TrainerCoachingSessionsMain';
import TrainerCoachingSessionsSectionErrorBoundary from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/components/TrainerCoachingSessionsSectionErrorBoundary';
import { TRAINER_COACHING_SESSIONS_ROUTES } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/config/trainer_coaching_sessions.url_config';
import hiLocale from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/locales/coaching_sessions_hi.json';
import {
  TrainerSessionsMockHandlers,
  resetTrainerSessionsMockData,
} from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/mocks/handlers/TrainerCoachingSessionsMockHandlers';
import { TrainerSessionsCreateSessionDtoSchema } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/schemas/TrainerCoachingSessionsDomainSchemas';
import { sanitizeCsvCell } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/utils/TrainerCoachingSessionsCsvSafety';
import { resolveSessionsQueryScope } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/utils/TrainerCoachingSessionsQueryScope';
import { TrainerInfrastructureUserSafeError } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/utils/TrainerCoachingSessionsTrainerInfrastructureUserSafeError';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => TRAINER_COACHING_SESSIONS_ROUTES.LIST,
  useSearchParams: () => new URLSearchParams(''),
}));

vi.mock('next-intl', () => ({
  useLocale: () => 'hi',
  useTranslations: (ns?: string) => (key: string, values?: Record<string, string | number>) => {
    const buckets: Record<string, Record<string, string>> = {
      TRAINER_SESSIONS: hiLocale.TRAINER_SESSIONS,
      TRAINER_INFRASTRUCTURE: hiLocale.TRAINER_INFRASTRUCTURE,
      TRAINER_SHELL: hiLocale.TRAINER_SHELL,
    };
    let text = (ns ? buckets[ns]?.[key] : undefined) ?? key;
    if (values) {
      Object.entries(values).forEach(([varName, val]) => {
        text = text.replaceAll(`{${varName}}`, String(val));
      });
    }
    return text;
  },
}));

vi.mock('@/lib/navigation_guard', () => ({ useTrainerNavigationGuard: () => true }));
vi.mock('@/components/trainer/navigation/TrainerDirtyFormGuard', () => ({
  useTrainerNavigationGuardStore: {
    getState: () => ({ setSourceDirty: vi.fn(), hasDirtySources: () => false }),
  },
}));

const defaultHandlers = [
  http.get('*/frontend_auth/auth/token', () => HttpResponse.json({ token: null }, { status: StatusCodes.OK })),
  ...TrainerSessionsMockHandlers,
];

const server = setupServer(...defaultHandlers);

describe('coaching_sessions security and safety regressions', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterAll(() => server.close());

  beforeEach(() => {
    resetTrainerSessionsMockData();
  });

  afterEach(() => {
    server.resetHandlers(...defaultHandlers);
    vi.restoreAllMocks();
  });

  it('surfaces only typed TrainerSessionsApiError messages and hides raw Error text', () => {
    const domainError = new TrainerSessionsApiError('This session slot is already booked.', 'SLOT_TAKEN', StatusCodes.CONFLICT);
    expect(TrainerInfrastructureUserSafeError(domainError, 'Fallback message')).toBe('This session slot is already booked.');
    expect(TrainerInfrastructureUserSafeError(new Error('DB connection password leak'), 'Fallback message')).toBe('Fallback message');
    expect(TrainerInfrastructureUserSafeError(new Error('Network timeout'), 'Fallback message')).toBe('Fallback message');
  });

  it('neutralizes CSV formula injection payloads and escapes quotes', () => {
    expect(sanitizeCsvCell('=HYPERLINK("https://evil.example")')).toBe('"\'=HYPERLINK(""https://evil.example"")"');
    expect(sanitizeCsvCell('+44')).toBe('"\'+44"');
    expect(sanitizeCsvCell('-10')).toBe('"\'-10"');
    expect(sanitizeCsvCell('@SUM(A1:A2)')).toBe('"\'@SUM(A1:A2)"');
    expect(sanitizeCsvCell('Morning HIIT')).toBe('"Morning HIIT"');
    expect(sanitizeCsvCell(undefined)).toBe('""');
  });

  it('returns deterministic tenant, branch, and user scope slots without a sync session user', () => {
    expect(resolveSessionsQueryScope()).toEqual({
      tenantId: 'no-tenant',
      branchId: 'all',
      userId: 'anon',
    });
  });

  it('rejects oversized location values in TrainerSessionsCreateSessionDtoSchema', () => {
    const result = TrainerSessionsCreateSessionDtoSchema.safeParse({
      type: 'Group',
      date: '2026-06-01',
      time: '09:00',
      duration: '60m',
      location: 'x'.repeat(121),
    });
    expect(result.success).toBe(false);
  });

  it('isolates render errors in SectionErrorBoundary and recovers via Retry', async () => {
    const user = userEvent.setup();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let shouldThrow = true;

    function FlakyChild() {
      if (shouldThrow) throw new Error('Simulated KPI render failure');
      return <div>Recovered sessions section</div>;
    }

    render(
      <TrainerCoachingSessionsSectionErrorBoundary
        sectionName="kpis"
        title={hiLocale.TRAINER_SESSIONS.TEXT_CS_SECTION_ERROR_TITLE}
        description={hiLocale.TRAINER_SESSIONS.TEXT_CS_SECTION_ERROR_DESCRIPTION}
        retryLabel={hiLocale.TRAINER_SESSIONS.TEXT_RETRY}
      >
        <FlakyChild />
      </TrainerCoachingSessionsSectionErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(hiLocale.TRAINER_SESSIONS.TEXT_CS_SECTION_ERROR_TITLE);
    shouldThrow = false;
    await user.click(screen.getByRole('button', { name: hiLocale.TRAINER_SESSIONS.TEXT_RETRY }));
    expect(screen.getByText('Recovered sessions section')).toBeInTheDocument();
  });

  it('renders coaching sessions workspace cleanly in Hindi with MSW fixtures', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <TrainerSessionsMain />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('trainer_sessions-export-csv')).toHaveTextContent(hiLocale.TRAINER_SESSIONS.TEXT_CS_EXPORT);
      expect(screen.getByText('Morning HIIT')).toBeInTheDocument();
    });
  }, 15000);
});
