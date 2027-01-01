// RESPONSIBILITY: Verifies section-level error boundary fallback, sanitized logging, and retry recovery.
// DATA FLOW: throwing child → AdminGymsHealthAlertsMonitoringSectionErrorBoundary → alert fallback → recovery.

import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import AdminGymsHealthAlertsMonitoringSectionErrorBoundary from '@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/components/AdminGymsHealthAlertsMonitoringSectionErrorBoundary';
import { configureAdminMonitoringAdapter } from '@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/utils/AdminGymsHealthAlertsMonitoringMonitoring';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));

describe('AdminGymsHealthAlertsMonitoringSectionErrorBoundary', () => {
  it('renders localized alert fallback with h2, reports sanitized context, and recovers on retry', () => {
    const captureException = vi.fn();
    configureAdminMonitoringAdapter({ captureException });
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    let shouldThrow = true;
    function Bomb() {
      if (shouldThrow) throw new Error('secret-token-value');
      return <p>Recovered section</p>;
    }

    render(
      <AdminGymsHealthAlertsMonitoringSectionErrorBoundary sectionId="table">
        <Bomb />
      </AdminGymsHealthAlertsMonitoringSectionErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('section_error_title');
    expect(captureException).toHaveBeenCalledWith(expect.objectContaining({
      module: 'gym_health_alerts:table',
    }));
    expect(JSON.stringify(captureException.mock.calls)).not.toContain('secret-token-value');

    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: 'GymHealthAlertsError.text_cef2fe093b' }));
    expect(screen.getByText('Recovered section')).toBeTruthy();
    spy.mockRestore();
    configureAdminMonitoringAdapter(null);
  });
});
