import { StatusCodes } from 'http-status-codes';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import TrainerCoachingProgressComparisonMain from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/components/TrainerCoachingProgressComparisonMain';
import { TRAINER_COACHING_PROGRESS_COMPARISON_API } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/config/trainer_coaching_progress_comparison.url_config';
import enLocale from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/locales/trainer_coaching_progress_comparison_tracking_en.json';
import { TRAINER_PROGRESS_TRACKING_MOCK_PROGRESS_ENTRIES } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/mocks/fixtures/TrainerCoachingProgressComparisonProgressTrackingMockData';
import { TrainerProgressTrackingBrowseMockHandlers } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/mocks/handlers/TrainerCoachingProgressComparisonProgressTrackingBrowseMockHandlers';
import { replaceTrainerProgressTrackingMockProgress } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/mocks/handlers/TrainerCoachingProgressComparisonProgressTrackingMockState';
import { useTrainerProgressTrackingStore } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/state/useTrainerCoachingProgressComparisonProgressTrackingStore';
import { TRAINER_PROGRESS_TRACKING_QUERY_KEYS } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/utils/TrainerCoachingProgressComparisonProgressTrackingQueryKeys';

vi.mock('react-apexcharts', () => ({
  default: () => <div data-testid="mock-apex-chart" />,
}));

vi.mock('next-intl', () => ({
  useLocale: () => 'en',
  useTranslations: (ns?: string) => (key: string, values?: Record<string, string | number>) => {
    const buckets: Record<string, Record<string, string>> = {
      TRAINER_PROGRESS_TRACKING: enLocale.TRAINER_PROGRESS_TRACKING,
      TRAINER_INFRASTRUCTURE: enLocale.TRAINER_INFRASTRUCTURE,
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

const server = setupServer(...TrainerProgressTrackingBrowseMockHandlers);

function renderMain() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <TrainerCoachingProgressComparisonMain />
    </QueryClientProvider>,
  );
}

describe('coaching_progress_comparison MSW behavioral flows', () => {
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
    server.resetHandlers();
    vi.restoreAllMocks();
  });

  it('loads members and comparison snapshots, toggles a third member, inspects QuickView, and exports CSV', async () => {
    const user = userEvent.setup();
    if (!('createObjectURL' in URL)) {
      Object.defineProperty(URL, 'createObjectURL', { value: () => 'blob:mock-csv', writable: true });
    }
    if (!('revokeObjectURL' in URL)) {
      Object.defineProperty(URL, 'revokeObjectURL', { value: () => undefined, writable: true });
    }
    const createObjectUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-csv');
    const revokeObjectUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);

    renderMain();

    await waitFor(() => {
      expect(screen.getByTestId('trainer_comparison-view-1')).toBeInTheDocument();
      expect(screen.getByTestId('trainer_comparison-view-2')).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('trainer_progress_tracking-progress-member-selector-3'));
    await waitFor(() => {
      expect(screen.getByTestId('trainer_comparison-view-3')).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('trainer_comparison-view-1'));
    const quickView = await screen.findByTestId('trainer_comparison-quick-view-modal');
    expect(within(quickView).getByText('Member #1')).toBeInTheDocument();
    await user.click(within(quickView).getByRole('button', { name: 'Close' }));
    expect(screen.queryByTestId('trainer_comparison-quick-view-modal')).not.toBeInTheDocument();

    await user.click(screen.getByTestId('trainer_comparison-export-csv'));
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectUrlSpy).toHaveBeenCalledWith('blob:mock-csv');
  }, 15000);

  it('shows comparison load error and recovers cleanly via Retry, and scopes query keys', async () => {
    const user = userEvent.setup();
    let failEntries = true;

    server.use(
      http.get('*/trainer/trainer_progress_tracking/:memberId/entries', () => {
        if (failEntries) {
          return HttpResponse.json(
            {
              success: false,
              requestId: 'comp-err-1',
              error: 'Comparison history unavailable',
              errorCode: 'SERVER_ERROR',
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
              message: 'Comparison history unavailable',
              data: null,
            },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return HttpResponse.json({
          success: true,
          requestId: 'comp-ok-2',
          message: 'Loaded.',
          data: { entries: [], total: 0, page: 1, limit: 100 },
        });
      }),
    );

    expect(TRAINER_COACHING_PROGRESS_COMPARISON_API.MEMBERS).toBe('/trainer/trainer_progress_tracking/members');
    expect(TRAINER_PROGRESS_TRACKING_QUERY_KEYS.completeHistory('1', { tenantId: 'gym-1', branchId: 'all', userId: 'trainer-1' })).toEqual([
      'trainer_progress_tracking',
      { tenantId: 'gym-1', branchId: 'all', userId: 'trainer-1' },
      'entries',
      '1',
      'complete-history',
    ]);

    renderMain();

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Comparison data could not be loaded.');
    });

    failEntries = false;
    server.resetHandlers();
    await user.click(screen.getByRole('button', { name: 'Retry' }));

    await waitFor(() => {
      expect(screen.getByTestId('trainer_comparison-view-1')).toBeInTheDocument();
    });
  }, 15000);
});
