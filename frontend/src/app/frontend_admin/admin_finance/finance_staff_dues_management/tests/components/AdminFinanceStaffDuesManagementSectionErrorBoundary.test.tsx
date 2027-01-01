import { render, screen, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AdminFinanceStaffDuesManagementSectionErrorBoundary from '@/app/frontend_admin/admin_finance/finance_staff_dues_management/components/AdminFinanceStaffDuesManagementSectionErrorBoundary';
import { logErrorToMonitoring } from '@/app/frontend_admin/admin_finance/finance_staff_dues_management/utils/AdminFinanceStaffDuesManagementMonitoring';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_staff_dues_management/utils/AdminFinanceStaffDuesManagementMonitoring', () => ({
  logErrorToMonitoring: vi.fn(),
}));

let shouldThrow = true;
function FlakyChild() {
  if (shouldThrow) throw new Error('boom secret sql');
  return <div>Recovered content</div>;
}

describe('AdminFinanceStaffDuesManagementSectionErrorBoundary', () => {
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
      <AdminFinanceStaffDuesManagementSectionErrorBoundary sectionId="kpis">
        <FlakyChild />
      </AdminFinanceStaffDuesManagementSectionErrorBoundary>
    );

    const alert = screen.getByRole('alert');
    expect(alert.textContent).not.toContain('boom secret sql');
    expect(screen.getByRole('heading', { level: 2, name: 'sectionErrorTitle' })).toBeTruthy();
    expect(logErrorToMonitoring).toHaveBeenCalledWith(expect.any(Error), {
      module: 'finance_staff_dues_management:kpis',
    });

    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: 'retry' }));
    expect(screen.getByText('Recovered content')).toBeTruthy();
  });
});
