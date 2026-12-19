import { render, screen } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { describe, expect, it, vi } from 'vitest';

import { logger } from '@/lib/logger';

import { SuperadminSystemOpsOverviewErrorBoundary } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_overview/components/SuperadminSystemOpsOverviewErrorBoundary';
import SuperadminSystemOpsOverviewError from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_overview/error';
import SuperadminSystemOpsOverviewHarness from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_overview/tests/harness/SuperadminSystemOpsOverviewHarness';
import { sanitizeSuperadminSystemOpsOverviewMessage } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_overview/utils/SuperadminSystemOpsOverviewFeedback';

function ThrowingChild() {
  throw new Error('Synthetic system ops overview crash');
}

describe('B31 system ops overview safety, telemetry, and HI localization checks', () => {
  it('links ErrorBoundary alert to its heading and logs sanitized metadata in HI', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const loggerSpy = vi.spyOn(logger, 'error').mockImplementation(() => undefined);

    render(
      <SuperadminSystemOpsOverviewHarness locale="hi">
        <SuperadminSystemOpsOverviewErrorBoundary>
          <ThrowingChild />
        </SuperadminSystemOpsOverviewErrorBoundary>
      </SuperadminSystemOpsOverviewHarness>,
    );

    const alert = screen.getByRole('alert');
    const headingId = alert.getAttribute('aria-labelledby');
    expect(headingId).toBeTruthy();
    expect(document.getElementById(headingId!)).toHaveTextContent('अनुभाग लोड नहीं हो सका');
    expect(loggerSpy).toHaveBeenCalledWith(
      'Superadmin system ops overview boundary caught render error',
      expect.objectContaining({ name: 'Error', componentStackDepth: expect.any(Number) }),
    );

    loggerSpy.mockRestore();
    consoleSpy.mockRestore();
  });

  it('logs sanitized route error metadata without exposing raw Error instance', () => {
    const loggerSpy = vi.spyOn(logger, 'error').mockImplementation(() => undefined);
    const syntheticError = Object.assign(new Error('SECRET SQL LEAK'), { digest: 'digest-123' });

    render(
      <SuperadminSystemOpsOverviewHarness locale="hi">
        <SuperadminSystemOpsOverviewError error={syntheticError} reset={vi.fn()} />
      </SuperadminSystemOpsOverviewHarness>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(loggerSpy).toHaveBeenCalledWith(
      'Superadmin system ops route error boundary triggered',
      { name: 'Error', digest: 'digest-123' },
    );

    loggerSpy.mockRestore();
  });

  it('masks 5xx and SQL/ORM errors while preserving safe 4xx messages', () => {
    const fallback = 'Safe overview fallback';
    expect(
      sanitizeSuperadminSystemOpsOverviewMessage('Upstream failure', StatusCodes.INTERNAL_SERVER_ERROR, fallback),
    ).toBe(fallback);
    expect(
      sanitizeSuperadminSystemOpsOverviewMessage('SELECT * FROM ops_summary', StatusCodes.BAD_REQUEST, fallback),
    ).toBe(fallback);
    expect(
      sanitizeSuperadminSystemOpsOverviewMessage('PrismaClientKnownRequestError', StatusCodes.UNPROCESSABLE_ENTITY, fallback),
    ).toBe(fallback);
    expect(
      sanitizeSuperadminSystemOpsOverviewMessage('Summary scope is temporarily restricted.', StatusCodes.FORBIDDEN, fallback),
    ).toBe('Summary scope is temporarily restricted.');
  });
});
