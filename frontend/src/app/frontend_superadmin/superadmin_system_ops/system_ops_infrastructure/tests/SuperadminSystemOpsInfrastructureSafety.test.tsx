import { render, screen } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { describe, expect, it, vi } from 'vitest';

import { logger } from '@/lib/logger';

import { SuperadminSystemOpsInfrastructureErrorBoundary } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/components/SuperadminSystemOpsInfrastructureErrorBoundary';
import SuperadminSystemOpsInfrastructureHeader from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/components/SuperadminSystemOpsInfrastructureHeader';
import SuperadminSystemOpsInfrastructureError from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/error';
import SuperadminSystemOpsInfrastructureHarness from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/tests/harness/SuperadminSystemOpsInfrastructureHarness';
import { sanitizeSuperadminInfrastructureMessage } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/utils/SuperadminSystemOpsInfrastructureFeedback';

function ThrowingChild() {
  throw new Error('Synthetic infrastructure section crash');
}

describe('B32 infrastructure safety, telemetry, and HI localization checks', () => {
  it('exposes localized aria-label on Header status SearchableDropdown in HI', () => {
    render(
      <SuperadminSystemOpsInfrastructureHarness locale="hi">
        <SuperadminSystemOpsInfrastructureHeader
          statusFilter="ALL"
          options={[{ value: 'ALL', label: 'सभी नोड' }]}
          isRefreshing={false}
          onStatusFilterChange={vi.fn()}
          onRefresh={vi.fn()}
        />
      </SuperadminSystemOpsInfrastructureHarness>,
    );
    expect(screen.getByRole('combobox', { name: 'स्थिति के अनुसार नोड फ़िल्टर करें' })).toBeInTheDocument();
  });

  it('links ErrorBoundary alert to its heading using own namespace and logs sanitized metadata in HI', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const loggerSpy = vi.spyOn(logger, 'error').mockImplementation(() => undefined);

    render(
      <SuperadminSystemOpsInfrastructureHarness locale="hi">
        <SuperadminSystemOpsInfrastructureErrorBoundary>
          <ThrowingChild />
        </SuperadminSystemOpsInfrastructureErrorBoundary>
      </SuperadminSystemOpsInfrastructureHarness>,
    );

    const alert = screen.getByRole('alert');
    const headingId = alert.getAttribute('aria-labelledby');
    expect(headingId).toBeTruthy();
    expect(document.getElementById(headingId!)).toHaveTextContent('व्यू लोड नहीं हो सका');
    expect(loggerSpy).toHaveBeenCalledWith(
      'Superadmin infrastructure boundary caught render error',
      expect.objectContaining({ name: 'Error', componentStackDepth: expect.any(Number) }),
    );

    loggerSpy.mockRestore();
    consoleSpy.mockRestore();
  });

  it('logs sanitized route error metadata without exposing raw Error instance', () => {
    const loggerSpy = vi.spyOn(logger, 'error').mockImplementation(() => undefined);
    const syntheticError = Object.assign(new Error('SECRET SQL LEAK'), { digest: 'infra-digest-1' });

    render(
      <SuperadminSystemOpsInfrastructureHarness locale="hi">
        <SuperadminSystemOpsInfrastructureError error={syntheticError} reset={vi.fn()} />
      </SuperadminSystemOpsInfrastructureHarness>,
    );

    expect(loggerSpy).toHaveBeenCalledWith(
      'Superadmin infrastructure route error boundary triggered',
      { name: 'Error', digest: 'infra-digest-1' },
    );
    loggerSpy.mockRestore();
  });

  it('masks 5xx and SQL/ORM errors while preserving safe 4xx messages', () => {
    const fallback = 'Safe infra fallback';
    expect(sanitizeSuperadminInfrastructureMessage('Boom', StatusCodes.INTERNAL_SERVER_ERROR, fallback)).toBe(fallback);
    expect(sanitizeSuperadminInfrastructureMessage('SELECT * FROM nodes', StatusCodes.BAD_REQUEST, fallback)).toBe(fallback);
    expect(sanitizeSuperadminInfrastructureMessage('Region filter is not enabled.', StatusCodes.FORBIDDEN, fallback)).toBe('Region filter is not enabled.');
  });
});
