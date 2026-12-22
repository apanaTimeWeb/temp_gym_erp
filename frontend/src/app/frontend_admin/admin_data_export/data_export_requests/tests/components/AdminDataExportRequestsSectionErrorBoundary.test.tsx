// RESPONSIBILITY: Verifies section-level error isolation, safe messaging, and retry recovery for AdminDataExportRequestsSectionErrorBoundary.
// DATA FLOW: throwing child -> AdminDataExportRequestsSectionErrorBoundary -> localized alert + retry -> recovered child

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AdminDataExportRequestsSectionErrorBoundary } from '@/app/frontend_admin/admin_data_export/data_export_requests/components/shell/AdminDataExportRequestsSectionErrorBoundary';
import { logErrorToMonitoring } from '@/app/frontend_admin/admin_data_export/data_export_requests/utils/AdminDataExportRequestsMonitoring';

vi.mock('@/app/frontend_admin/admin_data_export/data_export_requests/utils/AdminDataExportRequestsMonitoring', () => ({
  logErrorToMonitoring: vi.fn(),
}));

function FlakyPresets({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('Secret export token=abc123');
  }
  return <div data-testid="healthy-presets">Presets Ready</div>;
}

describe('AdminDataExportRequestsSectionErrorBoundary', () => {
  it('isolates presets crashes, redacts raw error text, logs safely, and recovers on retry', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();
    let shouldThrow = true;

    const { rerender } = render(
      <AdminDataExportRequestsSectionErrorBoundary sectionId="presets">
        <FlakyPresets shouldThrow={shouldThrow} />
      </AdminDataExportRequestsSectionErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.queryByText(/token=abc123/i)).not.toBeInTheDocument();
    expect(logErrorToMonitoring).toHaveBeenCalledWith(expect.any(Error), {
      module: 'data_export_requests:presets',
    });

    shouldThrow = false;
    rerender(
      <AdminDataExportRequestsSectionErrorBoundary sectionId="presets">
        <FlakyPresets shouldThrow={shouldThrow} />
      </AdminDataExportRequestsSectionErrorBoundary>,
    );

    await user.click(screen.getByRole('button', { name: /retry section/i }));
    expect(screen.getByTestId('healthy-presets')).toBeInTheDocument();
    consoleSpy.mockRestore();
  });
});
