// RESPONSIBILITY: Tests SuperadminSystemOpsInfrastructureUptimeChart states. Business/data orchestration is delegated to module-owned hooks.
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import SuperadminSystemOpsInfrastructureUptimeChart from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/components/SuperadminSystemOpsInfrastructureUptimeChart';
import { useSuperadminSystemOpsInfrastructureUptime } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/hooks/useSuperadminSystemOpsInfrastructureUptime';

vi.mock('next/dynamic', () => ({ default: () => () => <div data-testid="superadmin_system_ops_infrastructure-superadmin-system-ops-infrastructure-uptime-chart-superadmin_system_ops_infrastructure-superadmin-system-ops-infrastructure-uptime-chart-superadmin_system_ops_infrastructure-uptime-chart-mock" /> }));
vi.mock('@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/hooks/useSuperadminSystemOpsInfrastructureTheme', () => ({ useSuperadminSystemOpsInfrastructureTheme: () => ({ theme: 'light' }) }));
vi.mock('next-intl', () => ({
  useLocale: () => 'en-IN',
  useTranslations: () => (key: string) => key,
}));
vi.mock('@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/hooks/useSuperadminSystemOpsInfrastructureUptime', () => ({
  useSuperadminSystemOpsInfrastructureUptime: vi.fn(),
}));

type UptimeQueryResult = ReturnType<typeof useSuperadminSystemOpsInfrastructureUptime>;
const buildUptimeState = (overrides: { isPending: boolean; isError: boolean; data: UptimeQueryResult['data']; refetch?: ReturnType<typeof vi.fn> }): UptimeQueryResult =>
  overrides as unknown as UptimeQueryResult;

describe('SuperadminSystemOpsInfrastructureUptimeChart', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders the loading state from the query contract', () => {
    vi.mocked(useSuperadminSystemOpsInfrastructureUptime).mockReturnValue(buildUptimeState({ isPending: true, isError: false, data: undefined }));
    render(<SuperadminSystemOpsInfrastructureUptimeChart />);
    expect(screen.getByTestId('superadmin_system_ops_infrastructure-superadmin-system-ops-infrastructure-uptime-chart-superadmin_system_ops_infrastructure-uptime-loading')).toBeInTheDocument();
  });

  it('renders an actionable error and retries after a failed query', () => {
    const refetch = vi.fn();
    vi.mocked(useSuperadminSystemOpsInfrastructureUptime).mockReturnValue(buildUptimeState({ isPending: false, isError: true, data: undefined, refetch }));
    render(<SuperadminSystemOpsInfrastructureUptimeChart />);
    fireEvent.click(screen.getByRole('button', { name: 'ui.retry' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('renders the chart when validated points are present', () => {
    vi.mocked(useSuperadminSystemOpsInfrastructureUptime).mockReturnValue(buildUptimeState({
      isPending: false,
      isError: false,
      data: { success: true, message: 'ok', requestId: 'req-up-1', data: [{ timestamp: '2026-01-01T00:00:00Z', uptimePercent: 99.9 }] },
    }));
    render(<SuperadminSystemOpsInfrastructureUptimeChart />);
    expect(screen.getByTestId('superadmin_system_ops_infrastructure-uptime-chart')).toBeInTheDocument();
  });

  it('renders the empty state when the API returns no points', () => {
    vi.mocked(useSuperadminSystemOpsInfrastructureUptime).mockReturnValue(buildUptimeState({
      isPending: false,
      isError: false,
      data: { success: true, message: 'ok', requestId: 'req-up-2', data: [] },
    }));
    render(<SuperadminSystemOpsInfrastructureUptimeChart />);
    expect(screen.getByTestId('superadmin_system_ops_infrastructure-superadmin-system-ops-infrastructure-uptime-chart-superadmin_system_ops_infrastructure-uptime-empty')).toBeInTheDocument();
  });
});
