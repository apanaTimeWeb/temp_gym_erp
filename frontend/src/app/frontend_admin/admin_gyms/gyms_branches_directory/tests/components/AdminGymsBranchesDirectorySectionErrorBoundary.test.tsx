import { render, screen, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AdminGymsBranchesDirectorySectionErrorBoundary from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/components/AdminGymsBranchesDirectorySectionErrorBoundary';
import { logErrorToMonitoring } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/utils/AdminGymsBranchesDirectoryMonitoring';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));
vi.mock('@/app/frontend_admin/admin_gyms/gyms_branches_directory/utils/AdminGymsBranchesDirectoryMonitoring', () => ({
  logErrorToMonitoring: vi.fn(),
}));

let shouldThrow = true;
function FlakyChild() {
  if (shouldThrow) throw new Error('boom secret sql');
  return <div>Recovered content</div>;
}

describe('AdminGymsBranchesDirectorySectionErrorBoundary', () => {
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
      <AdminGymsBranchesDirectorySectionErrorBoundary sectionId="cards">
        <FlakyChild />
      </AdminGymsBranchesDirectorySectionErrorBoundary>
    );

    const alert = screen.getByRole('alert');
    expect(alert.textContent).not.toContain('boom secret sql');
    expect(screen.getByRole('heading', { level: 2, name: 'sectionErrorTitle' })).toBeTruthy();
    expect(logErrorToMonitoring).toHaveBeenCalledWith(expect.any(Error), {
      module: 'gyms_branches_directory:cards',
    });

    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: 'retry' }));
    expect(screen.getByText('Recovered content')).toBeTruthy();
  });
});
