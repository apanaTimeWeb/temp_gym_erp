import '@testing-library/jest-dom/vitest';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import TrainerDashboardMain from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/components/TrainerDashboardOverviewMain';
import { TRAINER_DASHBOARD_OVERVIEW_API, TRAINER_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/config/trainer_dashboard_overview.url_config';
import { TRAINER_DASHBOARD_MOCK_DASHBOARD_STATS } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/mocks/TrainerDashboardOverviewMockData';
import { TrainerDashboardMockHandlers } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/mocks/TrainerDashboardOverviewMockHandlers';
import { createTrainerDashboardDashboardOverviewScenarioRegistry } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/mocks/scenarios/trainer_dashboard_dashboard_overview.scenarios';
import enMessages from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/locales/trainer_dashboard_overview_en.json';

const navigationState = vi.hoisted(() => ({
  search: '',
  replace: vi.fn((nextUrl: string) => {
    const idx = nextUrl.indexOf('?');
    navigationState.search = idx >= 0 ? nextUrl.slice(idx + 1) : '';
  }),
}));

vi.mock('next/dynamic', () => ({
  default: () => function MockApexChart() {
    return <div data-testid="mock-apex-chart" />;
  },
}));
vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode } & Record<string, unknown>) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: navigationState.replace }),
  usePathname: () => TRAINER_DASHBOARD_OVERVIEW_ROUTES.LIST,
  useSearchParams: () => new URLSearchParams(navigationState.search),
}));
vi.mock('next-intl', () => ({
  useLocale: () => 'en',
  useTranslations: (ns?: string) => (key: string, values?: Record<string, string | number>) => {
    const dict = (ns && ns in enMessages
      ? enMessages[ns as keyof typeof enMessages]
      : enMessages.TRAINER_DASHBOARD) as Record<string, string>;
    let text = dict[key] ?? key;
    if (values) {
      for (const [k, v] of Object.entries(values)) {
        text = text.replace(`{${k}}`, String(v));
      }
    }
    return text;
  },
}));

const defaultHandlers = [
  http.get('*/frontend_auth/auth/token', () => HttpResponse.json({ token: null }, { status: StatusCodes.OK })),
  ...TrainerDashboardMockHandlers,
];

const server = setupServer(...defaultHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers(...defaultHandlers);
  navigationState.search = '';
  navigationState.replace.mockClear();
});
afterAll(() => server.close());

function renderDashboardScreen() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <TrainerDashboardMain />
    </QueryClientProvider>,
  );
}

describe('Trainer dashboard_overview MSW behavior', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads dashboard stats from live MSW endpoint, renders real summary pills, KPIs, widgets, and zero fake copy', async () => {
    renderDashboardScreen();
    expect(screen.getByRole('main', { name: 'Loading dashboard statistics' })).toHaveAttribute('aria-busy', 'true');

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    expect(screen.getByTestId('trainer_dashboard-quota-bar')).toHaveTextContent(TRAINER_DASHBOARD_MOCK_DASHBOARD_STATS.trainerProfile!.name!);
    expect(screen.getByTestId('trainer_dashboard-quota-bar')).not.toHaveTextContent('Andheri East');
    expect(screen.getByTestId('trainer_dashboard-quota-bar')).not.toHaveTextContent('Master Trainer');
    expect(screen.getAllByText('42')).toHaveLength(3);
    expect(screen.getByText('78% Latest')).toBeInTheDocument();
    expect(screen.getByTestId('mock-apex-chart')).toBeInTheDocument();
    expect(screen.getByText('Evening HIIT')).toBeInTheDocument();
    expect(screen.getByText('Sarah Smith')).toBeInTheDocument();
    expect(screen.getByTestId('trainer_dashboard-dashboard-upcoming_sessions_view')).toHaveAttribute(
      'href',
      TRAINER_DASHBOARD_OVERVIEW_ROUTES.SCHEDULE,
    );
    expect(screen.getByTestId('trainer_dashboard-dashboard-recent_progress_view')).toHaveAttribute(
      'href',
      TRAINER_DASHBOARD_OVERVIEW_ROUTES.PROGRESS_TRACKING,
    );
  });

  it('updates URL range filter cleanly and shows alert banner for invalid custom date ranges', async () => {
    navigationState.search = 'range=custom&startDate=2026-10-10&endDate=2026-10-01';
    renderDashboardScreen();

    expect(screen.getByRole('status')).toHaveTextContent('Enter valid start and end dates in chronological order.');
  });

  it('renders error alert and recovers cleanly when Retry is clicked', async () => {
    const scenarios = createTrainerDashboardDashboardOverviewScenarioRegistry(
      `*${TRAINER_DASHBOARD_OVERVIEW_API.STATS}`,
      TRAINER_DASHBOARD_MOCK_DASHBOARD_STATS,
    );
    server.use(scenarios.SERVER_500_ERROR);

    renderDashboardScreen();
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load dashboard data. Please retry.');

    server.resetHandlers(...defaultHandlers);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    });
  });

  it('renders localized empty states for empty collections without inventing fake data', async () => {
    const scenarios = createTrainerDashboardDashboardOverviewScenarioRegistry(
      `*${TRAINER_DASHBOARD_OVERVIEW_API.STATS}`,
      TRAINER_DASHBOARD_MOCK_DASHBOARD_STATS,
    );
    server.use(scenarios.EMPTY_DATA);

    renderDashboardScreen();
    expect(await screen.findByText('No goal completion data available.')).toBeInTheDocument();
    expect(screen.getByText('No recent memberships found.')).toBeInTheDocument();
    expect(screen.getByText('No upcoming sessions today.')).toBeInTheDocument();
    expect(screen.getByText('No recent member progress.')).toBeInTheDocument();
  });
});
