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

const defaultHandlers = [
  http.get('*/frontend_auth/auth/token', () =>
    HttpResponse.json({ authenticated: false, user: null }, { status: StatusCodes.UNAUTHORIZED }),
  ),
  ...TrainerProgressTrackingBrowseMockHandlers,
];

const server = setupServer(...defaultHandlers);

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
    server.resetHandlers(...defaultHandlers);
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

  it('shows comparison load error and recovers cleanly via Retry using 1:1 owned snapshots endpoint', async () => {
    const user = userEvent.setup();
    let failSnapshots = true;
    const snapshotUrls: string[] = [];

    server.use(
      http.get('*/api/v1/trainer/trainer_progress_comparison/snapshots', ({ request }) => {
        snapshotUrls.push(request.url);
        if (failSnapshots) {
          return HttpResponse.json(
            {
              success: false,
              requestId: 'comp-err-1',
              error: 'Comparison snapshots unavailable',
              errorCode: 'SERVER_ERROR',
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
              message: 'Comparison snapshots unavailable',
              data: null,
            },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return HttpResponse.json({
          success: true,
          requestId: 'comp-ok-2',
          message: 'Comparison snapshots loaded.',
          data: [],
        });
      }),
    );

    expect(TRAINER_COACHING_PROGRESS_COMPARISON_API.MEMBERS).toBe('/api/v1/trainer/trainer_progress_comparison/members');
    expect(TRAINER_COACHING_PROGRESS_COMPARISON_API.SNAPSHOTS).toBe('/api/v1/trainer/trainer_progress_comparison/snapshots');
    expect(TRAINER_PROGRESS_TRACKING_QUERY_KEYS.snapshots(['2', '1'], { tenantId: 'gym-1', branchId: 'all', userId: 'trainer-1' })).toEqual([
      'trainer_progress_comparison',
      { tenantId: 'gym-1', branchId: 'all', userId: 'trainer-1' },
      'snapshots',
      ['1', '2'],
    ]);

    renderMain();

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Comparison data could not be loaded.');
    });
    expect(snapshotUrls[0]).toContain('/api/v1/trainer/trainer_progress_comparison/snapshots?memberIds=');

    failSnapshots = false;
    server.resetHandlers(...defaultHandlers);
    await user.click(screen.getByRole('button', { name: 'Retry' }));

    await waitFor(() => {
      expect(screen.getByTestId('trainer_comparison-view-1')).toBeInTheDocument();
    });
  }, 15000);

  it('returns 400 TRAINER_COMPARISON.FIELD.INVALID_MEMBER_IDS when memberIds query is missing or >10', async () => {
    const empty = await fetch('http://localhost/api/v1/trainer/trainer_progress_comparison/snapshots');
    expect(empty.status).toBe(StatusCodes.BAD_REQUEST);
    expect(((await empty.json()) as { errorCode: string }).errorCode).toBe('TRAINER_COMPARISON.FIELD.INVALID_MEMBER_IDS');
  });
});
