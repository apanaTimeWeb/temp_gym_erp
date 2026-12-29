import { StatusCodes } from 'http-status-codes';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { TrainerProgressComparisonApiError } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/api/TrainerCoachingProgressComparisonProgressTrackingApi';
import TrainerCoachingProgressComparisonMain from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/components/TrainerCoachingProgressComparisonMain';
import TrainerCoachingProgressComparisonSectionErrorBoundary from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/components/TrainerCoachingProgressComparisonSectionErrorBoundary';
import hiLocale from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/locales/trainer_coaching_progress_comparison_tracking_hi.json';
import { TRAINER_PROGRESS_TRACKING_MOCK_PROGRESS_ENTRIES } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/mocks/fixtures/TrainerCoachingProgressComparisonProgressTrackingMockData';
import { TrainerProgressTrackingBrowseMockHandlers } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/mocks/handlers/TrainerCoachingProgressComparisonProgressTrackingBrowseMockHandlers';
import { replaceTrainerProgressTrackingMockProgress } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/mocks/handlers/TrainerCoachingProgressComparisonProgressTrackingMockState';
import { TrainerProgressTrackingCreateProgressEntrySchema } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/schemas/TrainerCoachingProgressComparisonProgressTrackingDomainSchemas';
import { useTrainerProgressTrackingStore } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/state/useTrainerCoachingProgressComparisonProgressTrackingStore';
import { sanitizeCsvCell } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/utils/TrainerCoachingProgressComparisonCsvSafety';
import { resolveComparisonQueryScope } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/utils/TrainerCoachingProgressComparisonQueryScope';
import { TrainerInfrastructureUserSafeError } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/utils/TrainerCoachingProgressComparisonTrainerInfrastructureUserSafeError';

vi.mock('react-apexcharts', () => ({
  default: () => <div data-testid="mock-apex-chart" />,
}));

vi.mock('next-intl', () => ({
  useLocale: () => 'hi',
  useTranslations: (ns?: string) => (key: string, values?: Record<string, string | number>) => {
    const buckets: Record<string, Record<string, string>> = {
      TRAINER_PROGRESS_TRACKING: hiLocale.TRAINER_PROGRESS_TRACKING,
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

const defaultHandlers = [
  http.get('*/frontend_auth/auth/token', () =>
    HttpResponse.json({ authenticated: false, user: null }, { status: StatusCodes.UNAUTHORIZED }),
  ),
  ...TrainerProgressTrackingBrowseMockHandlers,
];

const server = setupServer(...defaultHandlers);

describe('coaching_progress_comparison security and safety regressions', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterAll(() => server.close());

  beforeEach(() => {
    useTrainerProgressTrackingStore.setState({
      selectedComparisonIds: ['1', '2'],
      activeComparisonMetric: 'weightChangeKg',
    });
    replaceTrainerProgressTrackingMockProgress([...TRAINER_PROGRESS_TRACKING_MOCK_PROGRESS_ENTRIES]);
  });

  afterEach(() => {
    server.resetHandlers(...defaultHandlers);
    vi.restoreAllMocks();
  });

  it('surfaces only typed TrainerProgressComparisonApiError messages and hides raw Error text', () => {
    const domainError = new TrainerProgressComparisonApiError('Member comparison is temporarily unavailable.', 'COMPARISON_UNAVAILABLE', StatusCodes.SERVICE_UNAVAILABLE);
    expect(TrainerInfrastructureUserSafeError(domainError, 'Fallback message')).toBe('Member comparison is temporarily unavailable.');
    expect(TrainerInfrastructureUserSafeError(new Error('Internal DB password leak'), 'Fallback message')).toBe('Fallback message');
    expect(TrainerInfrastructureUserSafeError(new Error('Network timeout'), 'Fallback message')).toBe('Fallback message');
  });

  it('neutralizes CSV formula injection payloads and escapes quotes', () => {
    expect(sanitizeCsvCell('=CMD|"/C calc"!A0')).toBe('"\'=CMD|""/C calc""!A0"');
    expect(sanitizeCsvCell('+1+2')).toBe('"\'+1+2"');
    expect(sanitizeCsvCell('-5')).toBe('"\'-5"');
    expect(sanitizeCsvCell('@SUM(A1:A2)')).toBe('"\'@SUM(A1:A2)"');
    expect(sanitizeCsvCell('Safe Name')).toBe('"Safe Name"');
    expect(sanitizeCsvCell(null)).toBe('""');
  });

  it('returns deterministic tenant, branch, and user scope slots even without a synchronous session user', () => {
    expect(resolveComparisonQueryScope()).toEqual({
      tenantId: 'no-tenant',
      branchId: 'all',
      userId: 'anon',
    });
  });

  it('rejects progress notes exceeding 1,000 characters via ERR_NOTES_MAX', () => {
    const result = TrainerProgressTrackingCreateProgressEntrySchema.safeParse({
      date: '2026-06-01',
      weightKg: 75,
      heightCm: 175,
      notes: 'a'.repeat(1001),
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.message === 'ERR_NOTES_MAX')).toBe(true);
    }
  });

  it('isolates render errors in SectionErrorBoundary and recovers via Retry', async () => {
    const user = userEvent.setup();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let shouldThrow = true;

    function FlakyChild() {
      if (shouldThrow) throw new Error('Simulated chart render crash');
      return <div>Recovered comparison section</div>;
    }

    render(
      <TrainerCoachingProgressComparisonSectionErrorBoundary
        sectionName="chart"
        title={hiLocale.TRAINER_PROGRESS_TRACKING.TEXT_PC_SECTION_ERROR_TITLE}
        description={hiLocale.TRAINER_PROGRESS_TRACKING.TEXT_PC_SECTION_ERROR_DESCRIPTION}
        retryLabel={hiLocale.TRAINER_PROGRESS_TRACKING.TEXT_RETRY}
      >
        <FlakyChild />
      </TrainerCoachingProgressComparisonSectionErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(hiLocale.TRAINER_PROGRESS_TRACKING.TEXT_PC_SECTION_ERROR_TITLE);
    shouldThrow = false;
    await user.click(screen.getByRole('button', { name: hiLocale.TRAINER_PROGRESS_TRACKING.TEXT_RETRY }));
    expect(screen.getByText('Recovered comparison section')).toBeInTheDocument();
  });

  it('renders comparison screen cleanly in Hindi with MSW fixtures', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <TrainerCoachingProgressComparisonMain />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('trainer_comparison-export-csv')).toHaveTextContent(hiLocale.TRAINER_PROGRESS_TRACKING.TEXT_PC_EXPORT_CSV);
    });
    expect(screen.getByTestId('trainer_comparison-view-1')).toBeInTheDocument();
  }, 15000);
});
