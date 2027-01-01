import { render, screen, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AdminGymsComparisonSectionErrorBoundary from '@/app/frontend_admin/admin_gyms/gyms_comparison/components/AdminGymsComparisonSectionErrorBoundary';
import { logAdminGymsComparisonError } from '@/app/frontend_admin/admin_gyms/gyms_comparison/utils/AdminGymsComparisonMonitoring';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));
vi.mock('@/app/frontend_admin/admin_gyms/gyms_comparison/utils/AdminGymsComparisonMonitoring', () => ({
  logAdminGymsComparisonError: vi.fn(),
}));

let shouldThrow = true;
function FlakyChild() {
  if (shouldThrow) throw new Error('boom secret sql');
  return <div>Recovered content</div>;
}

describe('AdminGymsComparisonSectionErrorBoundary', () => {
  const originalError = console.error;
  beforeEach(() => {
    shouldThrow = true;
    vi.clearAllMocks();
    console.error = vi.fn();
  });
  afterEach(() => {
    console.error = originalError;
  });

  it('renders localized alert fallback with h2, logs sanitized context, and recovers on retry', () => {
    render(
      <AdminGymsComparisonSectionErrorBoundary sectionId="table">
        <FlakyChild />
      </AdminGymsComparisonSectionErrorBoundary>
    );

    const alert = screen.getByRole('alert');
    expect(alert.textContent).not.toContain('boom secret sql');
    expect(screen.getByRole('heading', { level: 2, name: 'section_error_title' })).toBeTruthy();
    expect(logAdminGymsComparisonError).toHaveBeenCalledWith(expect.any(Error), 'gyms_comparison:table');

    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: 'error_retry' }));
    expect(screen.getByText('Recovered content')).toBeTruthy();
  });
});
