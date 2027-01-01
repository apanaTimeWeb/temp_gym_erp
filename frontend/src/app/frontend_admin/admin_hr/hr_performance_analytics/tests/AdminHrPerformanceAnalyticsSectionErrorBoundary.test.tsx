// RESPONSIBILITY: Verifies section-level error boundary fallback, sanitized logging, and retry recovery.
// DATA FLOW: throwing child → AdminHrPerformanceAnalyticsSectionErrorBoundary → alert fallback → recovery.

import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { logger } from '@/lib/logger';
import AdminHrPerformanceAnalyticsSectionErrorBoundary from '@/app/frontend_admin/admin_hr/hr_performance_analytics/components/AdminHrPerformanceAnalyticsSectionErrorBoundary';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/logger', () => ({ logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() } }));

describe('AdminHrPerformanceAnalyticsSectionErrorBoundary', () => {
  it('renders localized alert fallback with h2, logs sanitized context, and recovers on retry', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    let shouldThrow = true;
    function Bomb() {
      if (shouldThrow) throw new Error('private-staff-salary-secret');
      return <p>Recovered section</p>;
    }

    render(
      <AdminHrPerformanceAnalyticsSectionErrorBoundary sectionId="charts">
        <Bomb />
      </AdminHrPerformanceAnalyticsSectionErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('admin_hr_performance_analytics.section_error_title');
    expect(logger.error).toHaveBeenCalledWith(
      'HR performance section error boundary captured an error',
      expect.objectContaining({ section: 'charts' }),
    );
    expect(JSON.stringify(vi.mocked(logger.error).mock.calls)).not.toContain('private-staff-salary-secret');

    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: 'hr.Error.text_cef2fe093b' }));
    expect(screen.getByText('Recovered section')).toBeTruthy();
    spy.mockRestore();
  });
});
