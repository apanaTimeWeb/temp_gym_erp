import '@testing-library/jest-dom/vitest';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { TrainerDashboardApiError } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/api/TrainerDashboardOverviewApi';
import TrainerDashboardMain from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/components/TrainerDashboardOverviewMain';
import TrainerDashboardOverviewSectionErrorBoundary from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/components/TrainerDashboardOverviewSectionErrorBoundary';
import { TRAINER_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/config/trainer_dashboard_overview.url_config';
import { TrainerDashboardMockHandlers } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/mocks/TrainerDashboardOverviewMockHandlers';
import { getTrainerDashboardQueryScope } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/utils/TrainerDashboardOverviewQueryScope';
import { getTrainerDashboardUserSafeError } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/utils/TrainerDashboardOverviewUserSafeError';
import hiMessages from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/locales/trainer_dashboard_overview_hi.json';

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
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => TRAINER_DASHBOARD_OVERVIEW_ROUTES.LIST,
  useSearchParams: () => new URLSearchParams(''),
}));
vi.mock('next-intl', () => ({
  useLocale: () => 'hi',
  useTranslations: (ns?: string) => (key: string, values?: Record<string, string | number>) => {
    const dict = (ns && ns in hiMessages
      ? hiMessages[ns as keyof typeof hiMessages]
      : hiMessages.TRAINER_DASHBOARD) as Record<string, string>;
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
afterEach(() => server.resetHandlers(...defaultHandlers));
afterAll(() => server.close());

describe('TrainerDashboardOverview security, safety, and Hindi parity', () => {
  it('never leaks raw Error.message and maps typed TrainerDashboardApiError safely', () => {
    const fallbacks = {
      network: 'Network fallback',
      timeout: 'Timeout fallback',
      unexpected: 'Unexpected fallback',
    };
    expect(getTrainerDashboardUserSafeError(new Error('SQL syntax stack leak'), fallbacks)).toBe('Unexpected fallback');
    expect(
      getTrainerDashboardUserSafeError(
        new TrainerDashboardApiError('raw', 0, 'NETWORK_ERROR'),
        fallbacks,
      ),
    ).toBe('Network fallback');
    expect(
      getTrainerDashboardUserSafeError(
        new TrainerDashboardApiError('raw', StatusCodes.GATEWAY_TIMEOUT, 'TIMEOUT'),
        fallbacks,
      ),
    ).toBe('Timeout fallback');
    expect(
      getTrainerDashboardUserSafeError(
        new TrainerDashboardApiError('Safe server message', StatusCodes.UNPROCESSABLE_ENTITY, 'VALIDATION_ERROR'),
        fallbacks,
      ),
    ).toBe('Safe server message');
  });

  it('derives deterministic tenant, branch, and user scopes', () => {
    expect(getTrainerDashboardQueryScope(null)).toEqual({
      tenantId: 'no-tenant',
      branchId: 'all',
      userId: 'anon',
    });
    expect(getTrainerDashboardQueryScope({ id: 'tr-1', tenantId: 't-9' })).toEqual({
      tenantId: 't-9',
      branchId: 'all',
      userId: 'tr-1',
    });
  });

  it('catches section render failures and recovers on retry', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let shouldThrow = true;

    function FlakyWidget() {
      if (shouldThrow) throw new Error('Widget boom');
      return <div>Recovered widget</div>;
    }

    render(
      <TrainerDashboardOverviewSectionErrorBoundary sectionName="KPIs">
        <FlakyWidget />
      </TrainerDashboardOverviewSectionErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(hiMessages.TRAINER_DASHBOARD.TEXT_DASHBOARD_SECTION_ERROR_TITLE);
    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: hiMessages.TRAINER_DASHBOARD.TEXT_RETRY }));
    expect(screen.getByText('Recovered widget')).toBeInTheDocument();
    consoleErrorSpy.mockRestore();
  });

  it('renders live MSW dashboard content in Hindi without raw translation keys', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <TrainerDashboardMain />
      </QueryClientProvider>,
    );

    expect(await screen.findByRole('heading', { name: hiMessages.TRAINER_DASHBOARD.TEXT_DASHBOARD })).toBeInTheDocument();
    expect(screen.getByText(hiMessages.TRAINER_DASHBOARD.TEXT_QUICK_ACTIONS)).toBeInTheDocument();
    expect(screen.getByText(hiMessages.TRAINER_DASHBOARD.TEXT_UPCOMING_SESSIONS)).toBeInTheDocument();
    expect(screen.getByText(hiMessages.TRAINER_DASHBOARD.TEXT_RECENT_PROGRESS)).toBeInTheDocument();
    expect(document.body.textContent ?? '').not.toMatch(/TEXT_DASHBOARD|TEXT_QUICK_ACTIONS|TEXT_UPCOMING_SESSIONS/);
  });
});
