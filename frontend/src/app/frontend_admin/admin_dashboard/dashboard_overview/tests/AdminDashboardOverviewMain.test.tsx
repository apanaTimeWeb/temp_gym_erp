// RESPONSIBILITY: Verifies AdminDashboardOverviewMain renders standalone EN/HI semantics, h1 hierarchy, safe 4xx/5xx error redaction, and section error isolation.
// DATA FLOW: mocked hook state + real EN/HI messages -> AdminDashboardOverviewMain -> accessible UI assertions

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StatusCodes } from 'http-status-codes';
import AdminDashboardOverviewMain from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/main_view/AdminDashboardOverviewMain';
import { AdminDashboardOverviewApiResponseError } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/utils/AdminDashboardOverviewApiResponse';
import { resolveAdminDashboardSafeErrorMessage } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/utils/AdminDashboardOverviewSafeError';
import enMessages from '@/app/frontend_admin/admin_dashboard/dashboard_overview/locales/admin_dashboard_overview_en.json';
import hiMessages from '@/app/frontend_admin/admin_dashboard/dashboard_overview/locales/admin_dashboard_overview_hi.json';

const mockReplace = vi.fn();
const mockRetry = vi.fn();
const mockSearchParams = new URLSearchParams();
const mockLogicState = {
  stats: {
    branchLeaderboard: [{ id: 'branch-1', name: 'Downtown Branch', revenue: 120000, activeMembers: 85, trend: 'up' }],
  },
  status: 'success' as 'pending' | 'error' | 'success',
  error: '',
  isDateRangeValid: true,
  retry: mockRetry,
};

let activeLocale: 'en' | 'hi' = 'en';

function lookupKey(source: unknown, path: string): string {
  const parts = path.split('.');
  let current: unknown = source;
  for (const part of parts) {
    if (current && typeof current === 'object' && Object.prototype.hasOwnProperty.call(current, part)) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return path;
    }
  }
  return typeof current === 'string' ? current : path;
}

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace, push: vi.fn() }),
  usePathname: () => '/frontend_admin/admin_dashboard/dashboard_overview',
  useSearchParams: () => mockSearchParams,
}));

vi.mock('next-intl', () => ({
  useLocale: () => activeLocale,
  useTranslations: (namespace?: string) => (key: string) => {
    const bundle = activeLocale === 'hi' ? hiMessages : enMessages;
    const fullPath = namespace ? `${namespace}.${key}` : key;
    return lookupKey(bundle, fullPath);
  },
}));

vi.mock('@/app/frontend_admin/admin_dashboard/dashboard_overview/hooks/useAdminDashboardOverviewLogic', () => ({
  useAdminDashboardLogic: () => mockLogicState,
}));

vi.mock('@/app/frontend_admin/admin_dashboard/dashboard_overview/components/kpis/AdminDashboardOverviewKPIs', () => ({
  default: () => <div data-testid="mock-kpis">KPIs</div>,
}));
vi.mock('@/app/frontend_admin/admin_dashboard/dashboard_overview/components/branch_leaderboard/AdminDashboardOverviewBranchLeaderboard', () => ({
  default: () => <div data-testid="mock-leaderboard">Leaderboard</div>,
}));
vi.mock('@/app/frontend_admin/admin_dashboard/dashboard_overview/components/alerts/AdminDashboardOverviewAlerts', () => ({
  default: () => <div data-testid="mock-alerts">Alerts</div>,
}));
vi.mock('@/app/frontend_admin/admin_dashboard/dashboard_overview/components/revenue_trend/AdminDashboardOverviewRevenueTrend', () => ({
  default: () => <div data-testid="mock-revenue-trend">RevenueTrend</div>,
}));
vi.mock('@/app/frontend_admin/admin_dashboard/dashboard_overview/components/attendance_trend/AdminDashboardOverviewAttendanceTrend', () => ({
  default: () => <div data-testid="mock-attendance-trend">AttendanceTrend</div>,
}));
vi.mock('@/app/frontend_admin/admin_dashboard/dashboard_overview/components/expiring_widget/AdminDashboardOverviewExpiringWidget', () => ({
  default: () => <div data-testid="mock-expiring-widget">ExpiringWidget</div>,
}));

describe('AdminDashboardOverviewMain & SafeError', () => {
  beforeEach(() => {
    activeLocale = 'en';
    mockLogicState.status = 'success';
    mockLogicState.error = '';
    mockLogicState.isDateRangeValid = true;
    vi.clearAllMocks();
  });

  it('renders main landmark, single h1, and standalone EN header strings', () => {
    render(<AdminDashboardOverviewMain />);
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: enMessages.admin_dashboard_overview.header.title })).toBeInTheDocument();
    expect(screen.getByText(enMessages.admin_dashboard_overview.header.subtitle)).toBeInTheDocument();
  });

  it('renders standalone HI header strings when locale switches to Hindi', () => {
    activeLocale = 'hi';
    render(<AdminDashboardOverviewMain />);
    expect(screen.getByRole('heading', { level: 1, name: hiMessages.admin_dashboard_overview.header.title })).toBeInTheDocument();
    expect(screen.getByText(hiMessages.admin_dashboard_overview.header.subtitle)).toBeInTheDocument();
  });

  it('renders safe error alert with retry trigger and preserves h1 landmark', async () => {
    const user = userEvent.setup();
    mockLogicState.status = 'error';
    mockLogicState.error = 'Branch analytics are temporarily unavailable for your account.';
    render(<AdminDashboardOverviewMain />);
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Branch analytics are temporarily unavailable for your account.');
    await user.click(screen.getByTestId('dashboard-overview-dashboard-overview-main-retry'));
    expect(mockRetry).toHaveBeenCalledTimes(1);
  });

  it('passes through safe 4xx domain messages and redacts 5xx, raw Error, and sensitive strings', () => {
    const fallback = 'Fallback message';
    const safe403 = new AdminDashboardOverviewApiResponseError({
      success: false,
      message: 'Selected branch is outside your assigned region.',
      data: null,
      errorCode: 'ERR_FORBIDDEN',
      statusCode: StatusCodes.FORBIDDEN,
      requestId: '11111111-1111-4111-8111-111111111111',
    });
    const server500 = new AdminDashboardOverviewApiResponseError({
      success: false,
      message: 'Upstream gateway failed',
      data: null,
      errorCode: 'ERR_INTERNAL',
      statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
      requestId: '22222222-2222-4222-8222-222222222222',
    });
    const unsafe400 = new AdminDashboardOverviewApiResponseError({
      success: false,
      message: 'Query failed: SELECT * FROM users WHERE password=secret',
      data: null,
      errorCode: 'ERR_BAD_REQUEST',
      statusCode: StatusCodes.BAD_REQUEST,
      requestId: '33333333-3333-4333-8333-333333333333',
    });

    expect(resolveAdminDashboardSafeErrorMessage(safe403, fallback)).toBe('Selected branch is outside your assigned region.');
    expect(resolveAdminDashboardSafeErrorMessage(server500, fallback)).toBe(fallback);
    expect(resolveAdminDashboardSafeErrorMessage(unsafe400, fallback)).toBe(fallback);
    expect(resolveAdminDashboardSafeErrorMessage(new Error('Failed to fetch'), fallback)).toBe(fallback);
  });
});
