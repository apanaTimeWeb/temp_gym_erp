// RESPONSIBILITY: Regression tests for Unit 30 BE-to-FE schema/URL parity, sticky z-index ladder, and ConfirmModal Escape/z-30 contract.
// DATA FLOW: Controlled BE-shaped payloads + rendered table/modal -> assertions -> zero network/DB.

import type { AnchorHTMLAttributes } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import AdminGymHealthAlertsTable from '@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/components/table/AdminGymsHealthAlertsMonitoringTable';
import AdminConfirmModal from '@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/components/feedback/AdminGymsHealthAlertsMonitoringConfirmModal';
import { ADMIN_GYMS_HEALTH_ALERTS_MONITORING_API } from '@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/config/admin_gyms_health_alerts_monitoring.url_config';
import { gymHealthAlertSchema } from '@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/schemas/AdminGymsHealthAlertsMonitoringSchemas';

const { mockUseLogic } = vi.hoisted(() => ({ mockUseLogic: vi.fn() }));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key, useLocale: () => 'en' }));
vi.mock('next/link', () => ({ default: ({ href, children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => <a href={href} {...props}>{children}</a> }));
vi.mock('@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/hooks/useAdminGymsHealthAlertsMonitoringLogic', () => ({ useAdminGymHealthAlertsLogic: () => mockUseLogic() }));
vi.mock('@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/components/AdminGymsHealthAlertsMonitoringTableSkeleton', () => ({ default: () => <div role="status">loading</div> }));

describe('Unit 30 parity, sticky z-index, and ConfirmModal regressions', () => {
  beforeEach(() => {
    mockUseLogic.mockReset();
  });

  it('normalizes BE uppercase severity and accepts additive backend fields', () => {
    const parsed = gymHealthAlertSchema.parse({
      id: '33333333-0000-4000-8000-000000000001',
      gymId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      branchId: '11111111-1111-4111-8111-111111111111',
      gymName: 'Andheri East',
      branchName: 'Andheri East',
      alertType: 'LOW_ATTENDANCE',
      severity: 'CRITICAL',
      status: 'OPEN',
      title: 'Attendance Drop',
      description: 'Below 40%',
      metric: '38%',
      threshold: '< 40%',
      detectedAt: '2026-12-29T08:00:00.000Z',
      resolvedAt: null,
      actionKey: 'attendance',
    });
    expect(parsed.severity).toBe('critical');
    expect(parsed.branchName).toBe('Andheri East');
    expect(parsed.status).toBe('OPEN');
    expect(parsed.resolvedAt).toBeNull();
  });

  it('keeps URL config aligned 1:1 with owning backend endpoints', () => {
    expect(ADMIN_GYMS_HEALTH_ALERTS_MONITORING_API.alerts).toBe('/api/v1/admin/gym-health-alerts');
    expect(ADMIN_GYMS_HEALTH_ALERTS_MONITORING_API.summary).toBe('/api/v1/admin/gym-health-alerts/summary');
    expect(ADMIN_GYMS_HEALTH_ALERTS_MONITORING_API.dismiss('abc-123')).toBe('/api/v1/admin/gym-health-alerts/abc-123/dismiss');
  });

  it('enforces sticky th z-10 and removes z-10 from sticky tbody td', () => {
    mockUseLogic.mockReturnValue({
      alerts: [{
        id: '33333333-0000-4000-8000-000000000001',
        gymId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        gymName: 'Andheri East',
        alertType: 'LOW_ATTENDANCE',
        severity: 'critical' as const,
        title: 'Attendance Drop',
        description: 'Below 40%',
        metric: '38%',
        threshold: '< 40%',
        detectedAt: '2026-12-29T08:00:00.000Z',
        actionKey: 'attendance',
      }],
      status: 'success',
      dismissAlert: vi.fn(),
      retryAlerts: vi.fn(),
      hasActiveFilters: false,
    });
    const { container } = render(<AdminGymHealthAlertsTable />);
    const firstTh = container.querySelector('thead th');
    const firstTd = container.querySelector('tbody td');
    expect(firstTh?.className).toContain('z-10');
    expect(firstTh?.className).not.toContain('z-20');
    expect(firstTd?.className).not.toContain('z-10');
  });

  it('renders ConfirmModal overlay at z-30 and cancels on Escape', () => {
    const onCancel = vi.fn();
    render(
      <AdminConfirmModal
        isOpen
        title="Dismiss alert"
        message="Confirm dismissal"
        onConfirm={vi.fn()}
        onCancel={onCancel}
      />,
    );
    const overlay = screen.getByTestId('admin_navigation-admin-confirm-modal-overlay');
    expect(overlay.className).toContain('z-30');
    expect(overlay.className).not.toContain('z-50');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
