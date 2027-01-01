import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { logger } from '@/lib/logger';

import { SUPERADMIN_JOBS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/api/superadmin_system_ops_jobs.query_keys';
import { SuperadminSystemOpsJobsErrorBoundary } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/components/SuperadminSystemOpsJobsErrorBoundary';
import SuperadminSystemOpsJobsHeader from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/components/SuperadminSystemOpsJobsHeader';
import RouteErrorBoundary from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/error';
import SuperadminSystemOpsJobsHarness from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/tests/harness/SuperadminSystemOpsJobsHarness';
import {
  sanitizeSuperadminJobsMessage,
  SUPERADMIN_JOBS_HTTP_STATUS,
} from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/utils/SuperadminSystemOpsJobsFeedback';

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  },
}));

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => false, user: { id: 'sa-1', role: 'SUPERADMIN', tenantId: 'global' } }),
}));

const ExplodingChild = () => {
  throw new Error('SELECT * FROM secret_jobs_table');
};

describe('SuperadminSystemOpsJobs safety, privacy, a11y, and HI localization', () => {
  it('masks 5xx, SQL/ORM, and stack-trace leakage while keeping safe messages', () => {
    const fallback = 'कार्रवाई विफल हुई। कृपया फिर से प्रयास करें।';
    expect(sanitizeSuperadminJobsMessage('Raw internal details', fallback, SUPERADMIN_JOBS_HTTP_STATUS.INTERNAL_SERVER_ERROR)).toBe(fallback);
    expect(sanitizeSuperadminJobsMessage('PrismaClientKnownRequestError: unique constraint failed', fallback)).toBe(fallback);
    expect(sanitizeSuperadminJobsMessage('SELECT * FROM jobs', fallback)).toBe(fallback);
    expect(sanitizeSuperadminJobsMessage('   ', fallback)).toBe(fallback);
    expect(sanitizeSuperadminJobsMessage('Job already cancelled', fallback)).toBe('Job already cancelled');
  });

  it('builds isolated session-scoped query keys', () => {
    expect(SUPERADMIN_JOBS_QUERY_KEYS.scopedAll({ userId: 'u1', role: 'SUPERADMIN', tenantId: 't1' })).toEqual([
      'superadmin_system_ops_jobs',
      'jobs',
      't1:SUPERADMIN:u1',
    ]);
    expect(SUPERADMIN_JOBS_QUERY_KEYS.scopedAll(null)).toEqual([
      'superadmin_system_ops_jobs',
      'jobs',
      'global:unknown:anonymous',
    ]);
  });

  it('renders Hindi localized filter combobox aria-labels without untranslated Roman Hinglish', () => {
    render(
      <SuperadminSystemOpsJobsHarness locale="hi">
        <SuperadminSystemOpsJobsHeader
          isRetrying={false}
          statusFilter="ALL"
          setStatusFilter={vi.fn()}
          queueFilter="ALL"
          setQueueFilter={vi.fn()}
          onClearCompleted={vi.fn()}
          onRetryAll={vi.fn()}
          onFilterChange={vi.fn()}
        />
      </SuperadminSystemOpsJobsHarness>,
    );

    expect(screen.getByRole('combobox', { name: 'स्थिति के अनुसार जॉब फ़िल्टर करें' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'कतार के अनुसार जॉब फ़िल्टर करें' })).toBeInTheDocument();
    expect(screen.getByText('सभी स्थितियाँ')).toBeInTheDocument();
    expect(screen.getByText('सभी कतारें')).toBeInTheDocument();
  });

  it('wires aria-labelledby and sanitized logger payloads in local and route error boundaries', () => {
    const errorSpy = vi.mocked(logger.error);
    errorSpy.mockClear();

    render(
      <SuperadminSystemOpsJobsHarness locale="hi">
        <SuperadminSystemOpsJobsErrorBoundary>
          <ExplodingChild />
        </SuperadminSystemOpsJobsErrorBoundary>
      </SuperadminSystemOpsJobsHarness>,
    );

    const alert = screen.getByRole('alert');
    const labelledBy = alert.getAttribute('aria-labelledby');
    expect(labelledBy).toBeTruthy();
    expect(document.getElementById(labelledBy!)).toHaveTextContent('अनुभाग लोड नहीं हो सका');
    expect(screen.queryByText(/secret_jobs_table/)).not.toBeInTheDocument();
    expect(errorSpy).toHaveBeenCalledWith(
      'system_ops_jobs render boundary caught error',
      expect.objectContaining({ name: 'Error', componentStackDepth: expect.any(Number) }),
    );
    expect(JSON.stringify(errorSpy.mock.calls)).not.toContain('secret_jobs_table');

    errorSpy.mockClear();
    const reset = vi.fn();
    render(
      <SuperadminSystemOpsJobsHarness locale="hi">
        <RouteErrorBoundary error={Object.assign(new Error('SQL password leak'), { digest: 'DIGEST-42' })} reset={reset} />
      </SuperadminSystemOpsJobsHarness>,
    );

    expect(errorSpy).toHaveBeenCalledWith('system_ops_jobs route error boundary caught error', {
      name: 'Error',
      digest: 'DIGEST-42',
    });
    expect(JSON.stringify(errorSpy.mock.calls)).not.toContain('SQL password leak');
    fireEvent.click(screen.getByRole('button', { name: 'फिर से प्रयास करें' }));
    expect(reset).toHaveBeenCalledTimes(1);
  });
});
